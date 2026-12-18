export const PALETTE = ['#F2A007', '#4FD1C5', '#F56565', '#9F7AEA', '#68D391', '#F687B3', '#63B3ED', '#ED8936']

export function colorFor(label: string): string {
  let h = 0
  for (let i = 0; i < label.length; i++) h = (h * 31 + label.charCodeAt(i)) >>> 0
  return PALETTE[h % PALETTE.length]
}
