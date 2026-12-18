import { captureAnswer } from './answers'

describe('captureAnswer', () => {
  it('records the next speech as the answer to the open question and makes an answer note', () => {
    const qa = [{ question: 'Doodh kitni der?', askedAtSec: 40 }]
    const { qa: next, note } = captureAnswer(qa, 'bees minute, dheemi aanch pe', 52)
    expect(next[0].answer).toBe('bees minute, dheemi aanch pe')
    expect(note).toMatchObject({ kind: 'answer', atSec: 52 })
    expect(note!.text).toContain('bees minute')
  })
  it('does nothing when there is no open question', () => {
    const qa = [{ question: 'x', askedAtSec: 1, answer: 'y' }]
    expect(captureAnswer(qa, 'hello', 5)).toEqual({ qa, note: null })
  })
  it('does nothing for empty speech', () => {
    const qa = [{ question: 'x', askedAtSec: 1 }]
    expect(captureAnswer(qa, '  ', 5).note).toBeNull()
  })
  it('caps the answer at 200 characters', () => {
    const qa = [{ question: 'x', askedAtSec: 1 }]
    expect(captureAnswer(qa, 'a'.repeat(500), 5).qa[0].answer).toHaveLength(200)
  })
})
