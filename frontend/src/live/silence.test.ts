import { rmsDb } from './silence'

describe('rmsDb', () => {
  it('is very low for silence', () => {
    expect(rmsDb(new Float32Array(512))).toBeLessThan(-90)
  })
  it('is around -3 dB for a full-scale sine', () => {
    const s = Float32Array.from({ length: 1024 }, (_, i) => Math.sin((i / 1024) * Math.PI * 2 * 8))
    expect(rmsDb(s)).toBeCloseTo(-3.01, 0)
  })
})
