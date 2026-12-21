import { hexToRgb, paintInstance, sameObject, strokeAcross } from './segmenter'

// 6x6 mask with a 3x3 object at x 1..3, y 1..3
function blockMask(objectValue: number) {
  const m = new Float32Array(36).fill(1 - objectValue)
  for (let y = 1; y <= 3; y++) for (let x = 1; x <= 3; x++) m[y * 6 + x] = objectValue
  return m
}
const alphaAt = (out: Uint8ClampedArray, x: number, y: number) => out[(y * 6 + x) * 4 + 3]

describe('hexToRgb', () => {
  it('reads the palette colours', () => {
    expect(hexToRgb('#F5D547')).toEqual([245, 213, 71])
  })
})

describe('paintInstance', () => {
  it('fills the object with a tint and gives its edge a solid outline', () => {
    const out = new Uint8ClampedArray(36 * 4)
    const n = paintInstance(blockMask(1), 6, 6, { x: 2, y: 2 }, { x: 0, y: 0, w: 6, h: 6 }, [245, 213, 71], out)
    expect(n).toBe(9)
    expect(alphaAt(out, 2, 2)).toBeGreaterThan(0) // inside: tinted
    expect(alphaAt(out, 1, 1)).toBe(255) // edge: solid outline
    expect(alphaAt(out, 2, 2)).toBeLessThan(255)
    expect(alphaAt(out, 0, 0)).toBe(0) // background untouched
    expect(Array.from(out.slice((2 * 6 + 2) * 4, (2 * 6 + 2) * 4 + 3))).toEqual([245, 213, 71])
  })

  it('works whichever value the model uses for the object, by reading it at the tapped point', () => {
    const out = new Uint8ClampedArray(36 * 4)
    expect(paintInstance(blockMask(0), 6, 6, { x: 2, y: 2 }, { x: 0, y: 0, w: 6, h: 6 }, [1, 2, 3], out)).toBe(9)
    expect(alphaAt(out, 0, 0)).toBe(0)
  })

  it('never paints outside the detected box', () => {
    const out = new Uint8ClampedArray(36 * 4)
    expect(paintInstance(blockMask(1), 6, 6, { x: 1, y: 2 }, { x: 0, y: 0, w: 2, h: 6 }, [1, 2, 3], out)).toBe(3)
    expect(alphaAt(out, 2, 2)).toBe(0)
  })
})

describe('sameObject', () => {
  it('matches a detection to its mask when the label matches and the boxes overlap', () => {
    const a = { label: 'bowl', box: { x: 0, y: 0, w: 100, h: 100 } }
    expect(sameObject(a, { label: 'bowl', box: { x: 10, y: 10, w: 100, h: 100 } })).toBe(true)
    expect(sameObject(a, { label: 'spoon', box: { x: 10, y: 10, w: 100, h: 100 } })).toBe(false)
    expect(sameObject(a, { label: 'bowl', box: { x: 300, y: 300, w: 50, h: 50 } })).toBe(false)
  })
})

describe('strokeAcross', () => {
  it('draws a short stroke through the middle of the object, inside the frame', () => {
    // box in video pixels; stroke comes back normalised to the frame
    const pts = strokeAcross({ x: 100, y: 200, w: 200, h: 100 }, 400, 400)
    expect(pts.length).toBeGreaterThanOrEqual(3)
    for (const p of pts) {
      expect(p.y).toBeCloseTo(0.625)
      expect(p.x).toBeGreaterThan(0.25)
      expect(p.x).toBeLessThan(0.75)
    }
    expect(pts.some((p) => Math.abs(p.x - 0.5) < 1e-9)).toBe(true)
  })

  it('stays inside the frame for objects at the edge', () => {
    for (const p of strokeAcross({ x: -50, y: 0, w: 60, h: 40 }, 400, 400)) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(1)
    }
  })
})
