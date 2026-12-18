export function rmsDb(samples: Float32Array): number {
  let sum = 0
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i]
  const rms = Math.sqrt(sum / Math.max(1, samples.length))
  return 20 * Math.log10(rms || 1e-6)
}

/** Tracks how long the microphone has been quiet, so Annapurna can ask during natural pauses. */
export function createSilenceDetector(stream: MediaStream, thresholdDb = -50) {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new AC()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  ctx.createMediaStreamSource(stream).connect(analyser)
  const buf = new Float32Array(analyser.fftSize)
  let quietSince = Date.now()
  const id = setInterval(() => {
    analyser.getFloatTimeDomainData(buf)
    if (rmsDb(buf) > thresholdDb) quietSince = Date.now()
  }, 200)
  return {
    silentForSec: () => (Date.now() - quietSince) / 1000,
    close() {
      clearInterval(id)
      ctx.close().catch(() => {})
    },
  }
}
