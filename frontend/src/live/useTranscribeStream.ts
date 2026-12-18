import { useEffect, useMemo, useRef, useState } from 'react'
import { downsampleToPcm16, TranscriptBuffer } from './pcm'

export type ListenStatus = 'off' | 'connecting' | 'live' | 'error'

const REGION = (import.meta.env.VITE_AWS_REGION as string | undefined) ?? 'ap-south-1'
const IDENTITY_POOL_ID = import.meta.env.VITE_IDENTITY_POOL_ID as string | undefined

/**
 * Streams the recording's microphone to Amazon Transcribe (hi-IN, handles Hinglish) while `active`.
 * Guest credentials come from a Cognito identity pool, so there is no login. Failures never stop recording:
 * Annapurna just keeps watching without words.
 */
export function useTranscribeStream(stream: MediaStream | null, active: boolean) {
  const buffer = useRef(new TranscriptBuffer())
  const [status, setStatus] = useState<ListenStatus>('off')

  useEffect(() => {
    const audio = stream?.getAudioTracks() ?? []
    if (!active || !audio.length || !IDENTITY_POOL_ID) return
    let stopped = false
    const queue: Uint8Array[] = []
    let wake: (() => void) | null = null
    const ctx = new AudioContext()
    const source = ctx.createMediaStreamSource(new MediaStream(audio))
    const proc = ctx.createScriptProcessor(4096, 1, 1)
    const mute = ctx.createGain()
    mute.gain.value = 0
    proc.onaudioprocess = (e) => {
      queue.push(downsampleToPcm16(e.inputBuffer.getChannelData(0), ctx.sampleRate))
      wake?.()
    }
    source.connect(proc)
    proc.connect(mute)
    mute.connect(ctx.destination)

    async function* audioStream() {
      while (!stopped) {
        if (!queue.length) await new Promise<void>((r) => (wake = r))
        wake = null
        const chunk = queue.shift()
        if (chunk) yield { AudioEvent: { AudioChunk: chunk } }
      }
    }

    let destroy = () => {}
    setStatus('connecting')
    ;(async () => {
      try {
        const [{ TranscribeStreamingClient, StartStreamTranscriptionCommand }, { fromCognitoIdentityPool }] = await Promise.all([
          import('@aws-sdk/client-transcribe-streaming'),
          import('@aws-sdk/credential-providers'),
        ])
        const client = new TranscribeStreamingClient({
          region: REGION,
          credentials: fromCognitoIdentityPool({ identityPoolId: IDENTITY_POOL_ID, clientConfig: { region: REGION } }),
        })
        destroy = () => client.destroy()
        const res = await client.send(
          new StartStreamTranscriptionCommand({ LanguageCode: 'hi-IN', MediaEncoding: 'pcm', MediaSampleRateHertz: 16000, AudioStream: audioStream() }),
        )
        if (!stopped) setStatus('live')
        for await (const ev of res.TranscriptResultStream ?? []) {
          for (const r of ev.TranscriptEvent?.Transcript?.Results ?? []) {
            buffer.current.push(r.Alternatives?.[0]?.Transcript ?? '', !r.IsPartial)
          }
        }
      } catch {
        if (!stopped) setStatus('error')
      }
    })()

    return () => {
      stopped = true
      wake?.()
      proc.disconnect()
      source.disconnect()
      ctx.close().catch(() => {})
      destroy()
      setStatus('off')
    }
  }, [stream, active])

  const source = useMemo(() => ({ takeDelta: () => buffer.current.takeDelta(), all: () => buffer.current.all() }), [])
  return { source, status }
}
