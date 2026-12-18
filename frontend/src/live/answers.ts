import type { LiveNote, LiveQA } from '../api/types'

const MAX_ANSWER = 200

/** The first thing said after Annapurna asks becomes the answer to her open question. */
export function captureAnswer(qa: LiveQA[], speech: string, atSec: number): { qa: LiveQA[]; note: LiveNote | null } {
  const text = speech.trim()
  const openIdx = qa.findIndex((q) => q.answer === undefined)
  if (!text || openIdx === -1) return { qa, note: null }
  const answer = text.slice(0, MAX_ANSWER)
  const next = qa.map((q, i) => (i === openIdx ? { ...q, answer } : q))
  const note: LiveNote = { id: `ans-${atSec}-${openIdx}`, text: `${qa[openIdx].question} → “${answer}”`, kind: 'answer', atSec }
  return { qa: next, note }
}
