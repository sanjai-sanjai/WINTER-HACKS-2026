import { createHttpClient } from './httpClient'

const BASE = 'https://api.example.com'
let fetchMock: ReturnType<typeof vi.fn>

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

it('createRecipe POSTs JSON to /recipes', async () => {
  fetchMock.mockResolvedValue(json({ recipeId: 'r1', videoUploadUrl: 'v', teacherPhotoUploadUrl: 'p' }, 201))
  const out = await createHttpClient(BASE).createRecipe({ dishName: 'H', teacherName: 'K', teacherRelation: 'Nani', videoMime: 'video/webm' })
  expect(out.recipeId).toBe('r1')
  const [url, init] = fetchMock.mock.calls[0]
  expect(url).toBe(`${BASE}/recipes`)
  expect(init.method).toBe('POST')
  expect(JSON.parse(init.body)).toEqual({ dishName: 'H', teacherName: 'K', teacherRelation: 'Nani', videoMime: 'video/webm' })
})

it('getRecipe passes lang and throws on 404', async () => {
  fetchMock.mockResolvedValueOnce(json({ id: 'r1' })).mockResolvedValueOnce(json({ error: 'Recipe not found' }, 404))
  const c = createHttpClient(BASE + '/')
  await c.getRecipe('r1', 'ta')
  expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/recipes/r1?lang=ta`)
  await expect(c.getRecipe('nope')).rejects.toThrow(/Recipe not found/)
})

it('compareStep and answers hit the right routes', async () => {
  fetchMock.mockResolvedValueOnce(json({ verdict: 'not_yet', advice: 'x' })).mockResolvedValueOnce(json({ id: 'r1', version: 2 }))
  const c = createHttpClient(BASE)
  await c.compareStep('r1', 3, 'b64')
  await c.answerQuestions('r1', [{ id: 'q1', answer: 'bees minute' }])
  expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/recipes/r1/steps/3/compare`)
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ photoJpegBase64: 'b64' })
  expect(fetchMock.mock.calls[1][0]).toBe(`${BASE}/recipes/r1/answers`)
})

it('speak returns an audio blob, or null when the server fails', async () => {
  fetchMock.mockResolvedValueOnce(new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), { status: 200 })).mockResolvedValueOnce(json({ error: 'x' }, 500))
  const c = createHttpClient(BASE)
  const blob = await c.speak('Nani?')
  expect(blob?.size).toBeGreaterThan(0)
  expect(await c.speak('Nani?')).toBeNull()
})

it('speak returns null when the network drops', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
  expect(await createHttpClient(BASE).speak('Nani?')).toBeNull()
})
