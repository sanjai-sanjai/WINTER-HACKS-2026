import { useCallback, useEffect, useRef, useState } from 'react'

const PREFERRED = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4']

export function pickMimeType(isTypeSupported: (t: string) => boolean): string {
  return PREFERRED.find((t) => isTypeSupported(t)) ?? ''
}

export function useRecorder(stream: MediaStream | null) {
  const recRef = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const startedAt = useRef(0)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [recording, setRecording] = useState(false)
  const [mime, setMime] = useState('')

  useEffect(() => {
    if (!recording) return
    const id = setInterval(() => setElapsedSec(Math.floor((Date.now() - startedAt.current) / 1000)), 500)
    return () => clearInterval(id)
  }, [recording])

  const start = useCallback(() => {
    if (!stream || typeof MediaRecorder === 'undefined') return false
    const type = pickMimeType((t) => MediaRecorder.isTypeSupported(t))
    const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 2_500_000 } : undefined)
    chunks.current = []
    rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
    rec.start(1000)
    recRef.current = rec
    startedAt.current = Date.now()
    setMime(rec.mimeType || type)
    setElapsedSec(0)
    setRecording(true)
    return true
  }, [stream])

  const stop = useCallback(
    () =>
      new Promise<Blob>((resolve) => {
        const rec = recRef.current
        setRecording(false)
        if (!rec || rec.state === 'inactive') return resolve(new Blob(chunks.current, { type: mime }))
        rec.onstop = () => resolve(new Blob(chunks.current, { type: rec.mimeType || mime }))
        rec.stop()
      }),
    [mime],
  )

  return { start, stop, elapsedSec, recording, mime }
}
