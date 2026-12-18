import type { ApiClient } from '../api/client'
import type { ObserveResponse } from '../api/types'

export interface ObserveLoopDeps {
  api: Pick<ApiClient, 'observe'>
  captureJpeg(): string
  takeTranscriptDelta(): string
  silentForSec(): number
  getState(): { notes: string[]; recentQuestions: string[]; secondsSinceLastQuestion: number; elapsedSec: number }
  onResult(r: ObserveResponse): void
  intervalSec?: number
  silenceSec?: number
}

/** Sends Annapurna one frame + recent speech every few seconds (sooner after a pause). Never overlaps calls. */
export function createObserveLoop(deps: ObserveLoopDeps) {
  const intervalMs = (deps.intervalSec ?? 6) * 1000
  const silenceMs = (deps.silenceSec ?? 4) * 1000
  let timer: ReturnType<typeof setInterval> | null = null
  let inFlight = false
  let lastCall = 0
  let running = false

  function tick() {
    if (!running || inFlight) return
    const since = Date.now() - lastCall
    const pausedLongEnough = deps.silentForSec() * 1000 >= silenceMs && since >= silenceMs
    if (since < intervalMs && !pausedLongEnough) return
    inFlight = true
    lastCall = Date.now()
    deps.api
      .observe({
        frameJpegBase64: deps.captureJpeg(),
        transcriptDelta: deps.takeTranscriptDelta(),
        ...deps.getState(),
      })
      .then((r) => running && deps.onResult(r))
      .catch(() => {
        /* a dropped observation is fine; recording carries on */
      })
      .finally(() => {
        inFlight = false
      })
  }

  return {
    start() {
      running = true
      lastCall = Date.now()
      timer = setInterval(tick, 1000)
    },
    stop() {
      running = false
      if (timer) clearInterval(timer)
      timer = null
    },
  }
}
