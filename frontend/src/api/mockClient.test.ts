import { createMockClient } from './mockClient'
import { NOTE_KINDS, PIPELINE_STAGES } from './types'

const input = { dishName: 'Gajar ka Halwa', teacherName: 'Kamla', teacherRelation: 'Nani', videoMime: 'video/webm' }

describe('mockClient', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('createRecipe then finishRecording then getRecipe goes PROCESSING -> READY through all stages', async () => {
    const api = createMockClient()
    const { recipeId } = await api.createRecipe(input)
    await api.finishRecording(recipeId, { liveNotes: [], liveQA: [], durationSec: 300 })
    const seen: string[] = []
    let r = await api.getRecipe(recipeId)
    expect(r.status).toBe('PROCESSING')
    seen.push(r.stage)
    for (let i = 0; i < 8; i++) {
      vi.advanceTimersByTime(1000)
      r = await api.getRecipe(recipeId)
      if (seen[seen.length - 1] !== r.stage) seen.push(r.stage)
    }
    expect(r.status).toBe('READY')
    expect(seen).toEqual(PIPELINE_STAGES)
    expect(r.dishName).toBe('Gajar ka Halwa')
    expect(r.teacher.relation).toBe('Nani')
    expect(r.steps.length).toBeGreaterThan(0)
  })

  it('observe returns at most one question and notes with valid kinds', async () => {
    const api = createMockClient()
    for (let i = 0; i < 6; i++) {
      const res = await api.observe({
        frameJpegBase64: '', transcriptDelta: '', notes: [], recentQuestions: [], secondsSinceLastQuestion: 99, elapsedSec: i * 6,
      })
      expect(typeof res.question === 'string' || res.question === null).toBe(true)
      for (const n of res.notes) expect(NOTE_KINDS).toContain(n.kind)
    }
  })

  it('answerQuestions fills answers and bumps version', async () => {
    const api = createMockClient()
    const [first] = await api.listRecipes()
    const before = await api.getRecipe(first.id)
    const q = before.openQuestions[0]
    const after = await api.answerQuestions(first.id, [{ id: q.id, answer: '10 minute' }])
    expect(after.version).toBe(before.version + 1)
    expect(after.openQuestions.find((x) => x.id === q.id)).toBeUndefined()
  })

  it('speak returns null', async () => {
    expect(await createMockClient().speak('Namaste')).toBeNull()
  })

  it('listRecipes includes the sample recipe', async () => {
    const list = await createMockClient().listRecipes()
    expect(list.some((r) => r.dishName === 'Gajar ka Halwa')).toBe(true)
  })
})
