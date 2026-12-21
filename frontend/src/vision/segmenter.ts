import type { Box, Detection } from './objectDetector'

// Keep in step with the installed @mediapipe/tasks-vision version (same runtime as the detector).
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm'
export const SEGMENTER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/interactive_segmenter_v2/magic_touch/int8/1/interactive_segmentation.task'

/** Frames are shrunk to this width before segmenting: plenty for an outline, and light on phones. */
const FRAME_W = 384
const MAX_INSTANCES = 2
const FILL_ALPHA = 105

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/**
 * Paints one object's mask into an RGBA buffer: a see-through tint inside, a solid outline on its edge,
 * and nothing outside the detector's box. The object is whatever value the mask holds at the seed point,
 * so this works whether the model marks objects as 1 or 0. Returns how many pixels were painted.
 */
export function paintInstance(
  mask: Float32Array,
  w: number,
  h: number,
  seed: { x: number; y: number },
  clip: Box,
  rgb: [number, number, number],
  out: Uint8ClampedArray,
): number {
  const sx = Math.min(w - 1, Math.max(0, Math.round(seed.x)))
  const sy = Math.min(h - 1, Math.max(0, Math.round(seed.y)))
  const objectOn = mask[sy * w + sx] > 0.5
  const x0 = Math.max(0, Math.floor(clip.x))
  const y0 = Math.max(0, Math.floor(clip.y))
  const x1 = Math.min(w, Math.ceil(clip.x + clip.w))
  const y1 = Math.min(h, Math.ceil(clip.y + clip.h))
  const inside = (x: number, y: number) =>
    x >= x0 && x < x1 && y >= y0 && y < y1 && mask[y * w + x] > 0.5 === objectOn
  let painted = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!inside(x, y)) continue
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)
      const i = (y * w + x) * 4
      out[i] = rgb[0]
      out[i + 1] = rgb[1]
      out[i + 2] = rgb[2]
      out[i + 3] = edge ? 255 : FILL_ALPHA
      painted++
    }
  }
  return painted
}

/** A detection and a mask belong to the same object when the label matches and the boxes overlap enough. */
export function sameObject(a: { label: string; box: Box }, b: { label: string; box: Box }): boolean {
  if (a.label !== b.label) return false
  const ix = Math.max(0, Math.min(a.box.x + a.box.w, b.box.x + b.box.w) - Math.max(a.box.x, b.box.x))
  const iy = Math.max(0, Math.min(a.box.y + a.box.h, b.box.y + b.box.h) - Math.max(a.box.y, b.box.y))
  const inter = ix * iy
  const union = a.box.w * a.box.h + b.box.w * b.box.h - inter
  return union > 0 && inter / union > 0.3
}

/**
 * The prompt for one object: a short stroke across the middle of its box, normalised to the frame.
 * (A lone tap returns an empty mask on the GPU path of this model; a stroke works everywhere.)
 */
export function strokeAcross(box: Box, videoW: number, videoH: number): { x: number; y: number }[] {
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  const cx = (box.x + box.w / 2) / videoW
  const cy = clamp((box.y + box.h / 2) / videoH)
  const half = (box.w * 0.15) / videoW
  return [-1, -0.5, 0, 0.5, 1].map((k) => ({ x: clamp(cx + k * half), y: cy }))
}

export interface MaskedObject {
  label: string
  /** Where the object was when it was cut out, in video pixels. */
  box: Box
  /** Its painted mask, covering the whole (shrunk) frame. */
  canvas: HTMLCanvasElement
  at: number
}

/**
 * Instance segmentation in the browser: the detector says what and where, then MediaPipe's
 * interactive segmenter (in a worker, so the camera never stutters) cuts each object out of the frame.
 */
export async function createSegmenter(color: (label: string) => string) {
  const worker = new Worker(new URL('./segmentWorker.ts', import.meta.url), { type: 'module' })
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('segmenter took too long to load')), 90_000)
    worker.onmessage = (e) => {
      if (e.data?.type === 'ready') { clearTimeout(timer); resolve() }
      if (e.data?.type === 'error') { clearTimeout(timer); reject(new Error(e.data.message)) }
    }
    worker.postMessage({ type: 'init', wasmUrl: WASM_URL, modelUrl: SEGMENTER_MODEL_URL })
  }).catch((err) => {
    worker.terminate()
    throw err
  })

  const frame = document.createElement('canvas')
  let objects: MaskedObject[] = []
  let pending: { id: number; dets: Detection[]; vw: number; vh: number } | null = null
  let nextId = 1

  worker.onmessage = (e) => {
    const msg = e.data
    if (msg?.type !== 'masks' || !pending || msg.id !== pending.id) return
    const { dets, vw, vh } = pending
    pending = null
    const fresh: MaskedObject[] = []
    msg.masks.forEach((m: { w: number; h: number; data: Float32Array }, i: number) => {
      const d = dets[i]
      if (!d) return
      const kx = m.w / vw
      const ky = m.h / vh
      const image = new ImageData(m.w, m.h)
      const seed = { x: (d.box.x + d.box.w / 2) * kx, y: (d.box.y + d.box.h / 2) * ky }
      const clip = { x: d.box.x * kx, y: d.box.y * ky, w: d.box.w * kx, h: d.box.h * ky }
      if (paintInstance(m.data, m.w, m.h, seed, clip, hexToRgb(color(d.label)), image.data) === 0) return
      const canvas = document.createElement('canvas')
      canvas.width = m.w
      canvas.height = m.h
      canvas.getContext('2d')?.putImageData(image, 0, 0)
      fresh.push({ label: d.label, box: d.box, canvas, at: performance.now() })
    })
    // New masks replace old ones of the same object; others stay until they go stale
    objects = [...fresh, ...objects.filter((o) => !fresh.some((f) => sameObject(f, o)))].slice(0, 6)
  }

  return {
    /** Ask for masks of the most confident objects. Ignored while the worker is still busy. */
    request(video: HTMLVideoElement, dets: Detection[]) {
      const vw = video.videoWidth
      const vh = video.videoHeight
      if (pending || !vw || !vh || dets.length === 0) return
      const pick = [...dets].sort((a, b) => b.score - a.score).slice(0, MAX_INSTANCES)
      frame.width = FRAME_W
      frame.height = Math.round((FRAME_W * vh) / vw)
      frame.getContext('2d')?.drawImage(video, 0, 0, frame.width, frame.height)
      const id = nextId++
      pending = { id, dets: pick, vw, vh }
      createImageBitmap(frame)
        .then((bitmap) =>
          worker.postMessage({ type: 'segment', id, bitmap, strokes: pick.map((d) => strokeAcross(d.box, vw, vh)) }, [bitmap]),
        )
        .catch(() => (pending = null))
    },
    /** Masks cut out recently enough to still be worth drawing. */
    masks(maxAgeMs: number): MaskedObject[] {
      const now = performance.now()
      return objects.filter((o) => now - o.at < maxAgeMs)
    },
    close() {
      worker.terminate()
    },
  }
}

export type Segmenter = Awaited<ReturnType<typeof createSegmenter>>
