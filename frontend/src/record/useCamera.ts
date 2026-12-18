import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraError = 'denied' | 'unsupported' | 'failed'
export type Facing = 'environment' | 'user'

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<CameraError | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [facing, setFacing] = useState<Facing>('environment')

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setStream(null)
  }, [])

  const start = useCallback(async (want: Facing = 'environment') => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('unsupported')
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: want, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      streamRef.current = s
      setStream(s)
      setFacing(want)
      setError(null)
    } catch (e) {
      const name = (e as { name?: string }).name
      setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'failed')
    }
  }, [])

  // The <video> may mount after the stream arrives (e.g. a page still loading), so track it as state.
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null)
  const bindVideo = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el
    setVideoEl(el)
  }, [])

  // Attach the stream to whichever <video> is on the page now.
  useEffect(() => {
    if (videoEl && stream && videoEl.srcObject !== stream) {
      videoEl.srcObject = stream
      Promise.resolve().then(() => videoEl.play()).catch(() => {})
    }
  }, [stream, videoEl])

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

  /** Switch rear ⇄ front camera (only between recordings: a recorder can't change streams mid-way). */
  const flip = useCallback(async () => {
    const next: Facing = facing === 'environment' ? 'user' : 'environment'
    stop()
    await start(next)
  }, [facing, start, stop])

  return { videoRef, bindVideo, stream, error, start, stop, captureJpeg, facing, flip }
}
