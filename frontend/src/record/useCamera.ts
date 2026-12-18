import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraError = 'denied' | 'unsupported' | 'failed'

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<CameraError | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setStream(null)
  }, [])

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('unsupported')
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      streamRef.current = s
      setStream(s)
      setError(null)
    } catch (e) {
      const name = (e as { name?: string }).name
      setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'failed')
    }
  }, [])

  // Attach the stream to whichever <video> currently holds the ref.
  useEffect(() => {
    const v = videoRef.current
    if (v && stream && v.srcObject !== stream) {
      v.srcObject = stream
      Promise.resolve().then(() => v.play()).catch(() => {})
    }
  }, [stream])

  useEffect(() => stop, [stop])

  /** Current frame as base64 JPEG (no data: prefix), or '' if no frame yet. */
  const captureJpeg = useCallback((maxWidth = 640, quality = 0.7): string => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return ''
    const scale = Math.min(1, maxWidth / v.videoWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(v.videoWidth * scale)
    canvas.height = Math.round(v.videoHeight * scale)
    canvas.getContext('2d')?.drawImage(v, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', quality).split(',')[1] ?? ''
  }, [])

  return { videoRef, stream, error, start, stop, captureJpeg }
}
