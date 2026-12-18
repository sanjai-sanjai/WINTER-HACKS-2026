import { pickMimeType } from './useRecorder'

describe('pickMimeType', () => {
  it('prefers mp4 when supported', () => {
    expect(pickMimeType(() => true)).toBe('video/mp4;codecs=avc1')
  })
  it('falls back to webm on Chrome', () => {
    const chrome = (t: string) => t.startsWith('video/webm')
    expect(pickMimeType(chrome)).toBe('video/webm;codecs=vp9,opus')
  })
  it("returns '' when nothing supported", () => {
    expect(pickMimeType(() => false)).toBe('')
  })
})
