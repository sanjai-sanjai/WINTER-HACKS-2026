import { useEffect, useRef, useState, type RefObject } from 'react'
import { colorFor } from './colors'
import { createDetector, toOverlayBox, type Detection, type Detector } from './objectDetector'

const FRAME_MS = 1000 / 12 // detection rate; plenty for a cooking scene and kind to phone batteries

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function draw(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, dets: Detection[]) {
  const { width: W, height: H } = ctx.canvas
  ctx.clearRect(0, 0, W, H)
  for (const d of dets) {
    const b = toOverlayBox(d.box, video.videoWidth, video.videoHeight, W, H)
    const color = colorFor(d.label)
    // Soft glowing outline hugging the object
    ctx.save()
    roundRect(ctx, b.x, b.y, b.w, b.h, Math.min(28, b.w / 4, b.h / 4))
    ctx.fillStyle = `${color}14`
    ctx.fill()
    ctx.shadowColor = color
    ctx.shadowBlur = 10
    ctx.lineWidth = 2.5
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.restore()
    // Label pill centred on the top edge
    const text = cap(d.label)
    ctx.font = '600 15px Figtree, system-ui, sans-serif'
    const tw = ctx.measureText(text).width + 22
    const lx = Math.min(W - tw - 4, Math.max(4, b.x + b.w / 2 - tw / 2))
    const ly = Math.max(4, b.y - 14)
    ctx.fillStyle = color
    roundRect(ctx, lx, ly, tw, 28, 14)
    ctx.fill()
    ctx.fillStyle = '#2A1710'
    ctx.fillText(text, lx + 11, ly + 19)
  }
}

export function DetectionOverlay({
  videoRef,
  enabled = true,
  onDetections,
}: {
  videoRef: RefObject<HTMLVideoElement | null>
  enabled?: boolean
  onDetections?(d: Detection[]): void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'off'>('loading')
  const onDetRef = useRef(onDetections)
  onDetRef.current = onDetections

  useEffect(() => {
    if (!enabled) return
    let detector: Detector | null = null
    let raf = 0
    let last = 0
    let alive = true

    createDetector()
      .then((d) => {
        if (!alive) return d.close()
        detector = d
        setStatus('ready')
        const loop = (t: number) => {
          raf = requestAnimationFrame(loop)
          const video = videoRef.current
          const canvas = canvasRef.current
          if (!video || !canvas || t - last < FRAME_MS) return
          last = t
          const rect = canvas.getBoundingClientRect()
          if (canvas.width !== Math.round(rect.width)) canvas.width = Math.round(rect.width)
          if (canvas.height !== Math.round(rect.height)) canvas.height = Math.round(rect.height)
          const ctx = canvas.getContext('2d')
          if (!ctx || !detector) return
          const dets = detector.detect(video, t)
          draw(ctx, video, dets)
          onDetRef.current?.(dets)
        }
        raf = requestAnimationFrame(loop)
      })
      .catch(() => alive && setStatus('off'))

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      detector?.close()
    }
  }, [enabled, videoRef])

  return (
    <div className="pointer-events-none absolute inset-0">
      <canvas ref={canvasRef} className="h-full w-full" aria-hidden />
      {status === 'loading' && enabled && (
        <span className="absolute bottom-36 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs text-white backdrop-blur">Waking up vision…</span>
      )}
    </div>
  )
}
