import { downsampleToPcm16, TranscriptBuffer } from './pcm'

it('downsamples 48 kHz float audio to 16 kHz little-endian int16', () => {
  const input = new Float32Array([0, 0.5, 1, -1, -0.5, 0, 1.5, 0.25, 0.25])
  const bytes = downsampleToPcm16(input, 48000, 16000)
  const view = new DataView(bytes.buffer)
  expect(bytes.byteLength).toBe(6) // 9 samples / 3 = 3 samples × 2 bytes
  expect(view.getInt16(0, true)).toBe(Math.round(0.5 * 0x7fff)) // average of 0, .5, 1
  expect(view.getInt16(2, true)).toBe(Math.round((-1.5 / 3) * 0x8000))
  expect(view.getInt16(4, true)).toBe(0x7fff * 0 + Math.round(((1 + 0.25 + 0.25) / 3) * 0x7fff)) // 1.5 clipped to 1
})

it('TranscriptBuffer hands out only new final text, once', () => {
  const b = new TranscriptBuffer()
  b.push('thoda sa ghee', false)
  expect(b.takeDelta()).toBe('')
  b.push('thoda sa ghee daalo', true)
  b.push('ab gajar', true)
  expect(b.takeDelta()).toBe('thoda sa ghee daalo ab gajar')
  expect(b.takeDelta()).toBe('')
  expect(b.all()).toBe('thoda sa ghee daalo ab gajar')
})
