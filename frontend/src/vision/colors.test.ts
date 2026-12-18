import { PALETTE, colorFor } from './colors'

describe('colorFor', () => {
  it('is stable and from palette', () => {
    expect(colorFor('bowl')).toBe(colorFor('bowl'))
    for (const l of ['bowl', 'spoon', 'carrot', 'knife', 'cup', 'ghee']) expect(PALETTE).toContain(colorFor(l))
  })
  it('gives different labels different colours in the common case', () => {
    expect(new Set(['bowl', 'spoon', 'carrot', 'knife'].map(colorFor)).size).toBeGreaterThan(2)
  })
})
