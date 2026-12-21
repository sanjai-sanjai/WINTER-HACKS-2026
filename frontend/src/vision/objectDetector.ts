
import { SEGMENTER_MODEL_URL } from './segmenter'

// Keep in step with the installed @mediapipe/tasks-vision version.
const MEDIAPIPE_VERSION = '1.4.0'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}
export interface Detection {
  label: string
  score: number
  box: Box
}

const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite'

/**
 * COCO labels that matter in a kitchen; everything else (person, chair…) is noise on screen.
 * Western dishes (pizza, cake, donut, sandwich) are left out: the model calls halwa and laddoos those.
 */
const KITCHEN = new Set([
  'bowl', 'cup', 'spoon', 'knife', 'fork', 'bottle', 'wine glass', 'carrot', 'broccoli', 'banana', 'apple',
  'orange', 'oven', 'microwave', 'sink', 'refrigerator',
])

export const isKitchenLabel = (label: string) => KITCHEN.has(label)

export async function createDetector() {
  // Loaded on demand so the heavy WASM bundle only ships to the camera screens.
  const { FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision')
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
  const make = (delegate: 'GPU' | 'CPU') =>
    ObjectDetector.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      scoreThreshold: 0.4,
      maxResults: 6,
    })
  const detector = await make('GPU').catch(() => make('CPU'))

  return {
    detect(video: HTMLVideoElement, tsMs: number): Detection[] {
      if (!video.videoWidth) return []
      const res = detector.detectForVideo(video, tsMs)
      return res.detections.flatMap((d) => {
        const c = d.categories[0]
        const b = d.boundingBox
        if (!c || !b || !isKitchenLabel(c.categoryName)) return []
        return [{ label: c.categoryName, score: c.score, box: { x: b.originX, y: b.originY, w: b.width, h: b.height } }]
      })
    },
    close() {
      detector.close()
    },
  }
}

export type Detector = Awaited<ReturnType<typeof createDetector>>

/** Map a box in video pixels to screen pixels for a <video> drawn with object-fit: cover. */
export function toOverlayBox(box: Box, videoW: number, videoH: number, viewW: number, viewH: number): Box {
  if (!videoW || !videoH) return { x: 0, y: 0, w: 0, h: 0 }
  const scale = Math.max(viewW / videoW, viewH / videoH)
  const offX = (viewW - videoW * scale) / 2
  const offY = (viewH - videoH * scale) / 2
  return { x: box.x * scale + offX, y: box.y * scale + offY, w: box.w * scale, h: box.h * scale }
}

/** Start downloading the vision runtime + model early (e.g. on the setup form) so the camera screen is instant. */
export function prewarmVision(): void {
  import('@mediapipe/tasks-vision').catch(() => {})
  fetch(MODEL_URL, { cache: 'force-cache' }).catch(() => {})
  fetch(SEGMENTER_MODEL_URL, { cache: 'force-cache' }).catch(() => {})
}
