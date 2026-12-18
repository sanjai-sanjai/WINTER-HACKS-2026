import { toOverlayBox } from './objectDetector'

describe('toOverlayBox', () => {
  it('maps center correctly for cover crop', () => {
    const vw = 1280, vh = 720, w = 375, h = 667
    const scale = Math.max(w / vw, h / vh)
    const offX = (w - vw * scale) / 2
    const offY = (h - vh * scale) / 2
    const box = { x: 540, y: 260, w: 200, h: 200 }
    const out = toOverlayBox(box, vw, vh, w, h)
    expect(out.w).toBeCloseTo(200 * scale)
    expect(out.h).toBeCloseTo(200 * scale)
    expect(out.x + out.w / 2).toBeCloseTo((640) * scale + offX)
    expect(out.y + out.h / 2).toBeCloseTo((360) * scale + offY)
  })
  it('returns zero box when video has no size yet', () => {
    expect(toOverlayBox({ x: 1, y: 1, w: 1, h: 1 }, 0, 0, 375, 667)).toEqual({ x: 0, y: 0, w: 0, h: 0 })
  })
})

describe('isKitchenLabel', () => {
  it('keeps utensils and raw ingredients but drops Western dishes it mistakes Indian food for', async () => {
    const { isKitchenLabel } = await import('./objectDetector')
    expect(isKitchenLabel('bowl')).toBe(true)
    expect(isKitchenLabel('carrot')).toBe(true)
    for (const wrong of ['pizza', 'donut', 'cake', 'sandwich', 'person']) expect(isKitchenLabel(wrong)).toBe(false)
  })
})
