import { createObserveLoop } from './observeLoop'
import type { ObserveRequest, ObserveResponse } from '../api/types'

const EMPTY: ObserveResponse = { notes: [], ingredients: [], question: null }

function setup(over: { silent?: () => number; observe?: () => Promise<ObserveResponse> } = {}) {
  const impl = over.observe ?? (() => Promise.resolve(EMPTY))
  const observe = vi.fn((_req: ObserveRequest) => impl())
  const onResult = vi.fn()
  const loop = createObserveLoop({
    api: { observe },
    captureJpeg: () => 'jpeg',
    takeTranscriptDelta: () => 'thoda sa ghee',
    silentForSec: over.silent ?? (() => 0),
    getState: () => ({ notes: [], recentQuestions: [], secondsSinceLastQuestion: 99, elapsedSec: 0 }),
    onResult,
    intervalSec: 6,
    silenceSec: 4,
  })
  return { observe, onResult, loop }
}

describe('observeLoop', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('fires every intervalSec', async () => {
    const { observe, onResult, loop } = setup()
    loop.start()
    await vi.advanceTimersByTimeAsync(5000)
    expect(observe).toHaveBeenCalledTimes(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(observe).toHaveBeenCalledTimes(1)
    expect(observe.mock.calls[0][0]).toMatchObject({ frameJpegBase64: 'jpeg', transcriptDelta: 'thoda sa ghee' })
    expect(onResult).toHaveBeenCalledWith(EMPTY)
    await vi.advanceTimersByTimeAsync(6000)
    expect(observe).toHaveBeenCalledTimes(2)
    loop.stop()
  })

  it('fires early when silentForSec >= silenceSec', async () => {
    const { observe, loop } = setup({ silent: () => 5 })
    loop.start()
    await vi.advanceTimersByTimeAsync(4000)
    expect(observe).toHaveBeenCalledTimes(1)
    loop.stop()
  })

  it('never overlaps: second tick skipped while first observe pending', async () => {
    let resolve!: (r: ObserveResponse) => void
    const { observe, loop } = setup({ observe: () => new Promise((r) => (resolve = r)) })
    loop.start()
    await vi.advanceTimersByTimeAsync(20000)
    expect(observe).toHaveBeenCalledTimes(1)
    resolve(EMPTY)
    await vi.advanceTimersByTimeAsync(6000)
    expect(observe).toHaveBeenCalledTimes(2)
    loop.stop()
  })

  it('observe rejection is swallowed and loop continues', async () => {
    const { observe, onResult, loop } = setup({ observe: () => Promise.reject(new Error('offline')) })
    loop.start()
    await vi.advanceTimersByTimeAsync(12000)
    expect(observe).toHaveBeenCalledTimes(2)
    expect(onResult).not.toHaveBeenCalled()
    loop.stop()
  })

  it('stop() prevents further calls', async () => {
    const { observe, loop } = setup()
    loop.start()
    loop.stop()
    await vi.advanceTimersByTimeAsync(30000)
    expect(observe).not.toHaveBeenCalled()
  })
})
