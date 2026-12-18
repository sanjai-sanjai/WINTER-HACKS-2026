// Pastel outline colours from the live-recording reference (yellow, leaf green, sky, marigold, rose, lilac).
export const PALETTE = ['#F5D547', '#A6E06B', '#93D4F2', '#F7A64A', '#F49AC1', '#C9AEF5']

export function colorFor(label: string): string {
  let h = 0
  for (let i = 0; i < label.length; i++) h = (h * 31 + label.toLowerCase().charCodeAt(i)) >>> 0
  return PALETTE[h % PALETTE.length]
}
