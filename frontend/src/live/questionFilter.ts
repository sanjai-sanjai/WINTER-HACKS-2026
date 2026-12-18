const MIN_GAP_SEC = 30
const DUPLICATE_OVERLAP = 0.6

const tokens = (s: string) => new Set(s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean))

function overlap(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0
  let inter = 0
  for (const t of a) if (b.has(t)) inter++
  return inter / Math.min(a.size, b.size)
}

/** Annapurna asks at most once every 30s and never repeats herself. */
export function shouldAskQuestion(candidate: string, recent: string[], secondsSinceLast: number): boolean {
  const c = tokens(candidate)
  if (!c.size || secondsSinceLast < MIN_GAP_SEC) return false
  return !recent.some((q) => overlap(c, tokens(q)) >= DUPLICATE_OVERLAP)
}
