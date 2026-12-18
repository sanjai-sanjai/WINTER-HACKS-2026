import { AnimatePresence, motion } from 'framer-motion'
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

function draw(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, dets: Detection[], t: number) {
  const { width: W, height: H } = ctx.canvas
  ctx.clearRect(0, 0, W, H)
  for (const d of dets) {
    const b = toOverlayBox(d.box, video.videoWidth, video.videoHeight, W, H)
    const color = colorFor(d.label)
    // Soft tinted fill + glowing animated outline
    ctx.save()
    roundRect(ctx, b.x, b.y, b.w, b.h, 18)
    ctx.fillStyle = `${color}22`
    ctx.fill()
    ctx.shadowColor = color
    ctx.shadowBlur = 16
    ctx.lineWidth = 3
    ctx.strokeStyle = color
    ctx.setLineDash([14, 8])
    ctx.lineDashOffset = -t / 40
    ctx.stroke()
    ctx.restore()
    // Label pill
    const text = `${d.label} ${Math.round(d.score * 100)}%`
    ctx.font = '600 14px Inter, system-ui, sans-serif'
    const tw = ctx.measureText(text).width + 18
    const ly = Math.max(4, b.y - 30)
    ctx.fillStyle = color
    roundRect(ctx, b.x, ly, tw, 24, 12)
    ctx.fill()
    ctx.fillStyle = '#1F1A3D'
    ctx.fillText(text, b.x + 9, ly + 17)
  }
}

export function DetectionOverlay({
  videoRef,
  enabled = true,
  extraLabels = [],
  onDetections,
}: {
  videoRef: RefObject<HTMLVideoElement | null>
  enabled?: boolean
  /** Exact ingredient names from Annapurna's brain (Bedrock), shown as floating chips. */
  extraLabels?: string[]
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
          draw(ctx, video, dets, t)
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
        <span className="absolute right-3 top-3 rounded-full bg-night/70 px-3 py-1 text-xs text-cream">👁️ Waking up vision…</span>
      )}
      <div className="absolute bottom-28 right-3 flex max-w-[60%] flex-col items-end gap-1.5" aria-live="polite">
        <AnimatePresence>
          {extraLabels.slice(-5).map((l) => (
            <motion.span
              key={l}
              initial={{ opacity: 0, x: 20, scale: 0.8 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-full px-3 py-1 text-sm font-semibold text-night shadow-lg"
              style={{ background: colorFor(l) }}
            >
              {l}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}
