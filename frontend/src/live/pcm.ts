/** Average-downsample float audio and encode as 16-bit little-endian PCM (what Transcribe Streaming expects). */
export function downsampleToPcm16(input: Float32Array, fromRate: number, toRate = 16000): Uint8Array {
  const ratio = fromRate / toRate
  const outLen = Math.floor(input.length / ratio)
  const view = new DataView(new ArrayBuffer(outLen * 2))
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio)
    const end = Math.min(input.length, Math.floor((i + 1) * ratio))
    let sum = 0
    for (let j = start; j < end; j++) sum += Math.max(-1, Math.min(1, input[j]))
    const s = sum / Math.max(1, end - start)
    view.setInt16(i * 2, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true)
  }
  return new Uint8Array(view.buffer)
}

/** Collects final transcript pieces; takeDelta() returns what arrived since the last call. */
export class TranscriptBuffer {
  private finals: string[] = []
  private taken = 0

  push(text: string, isFinal: boolean) {
    if (isFinal && text.trim()) this.finals.push(text.trim())
  }

  takeDelta(): string {
    const delta = this.finals.slice(this.taken).join(' ')
    this.taken = this.finals.length
    return delta
  }

  all(): string {
    return this.finals.join(' ')
  }
}
