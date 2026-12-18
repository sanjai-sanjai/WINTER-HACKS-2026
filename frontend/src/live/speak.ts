import type { ApiClient } from '../api/client'

function browserSpeak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') return resolve()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'hi-IN'
    u.rate = 0.95
    const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('hi'))
    if (voice) u.voice = voice
    u.onend = () => resolve()
    u.onerror = () => resolve()
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  })
}

/** Speak with Annapurna's Polly voice; fall back to the browser's own voice. Never throws. */
export async function speakText(text: string, api: Pick<ApiClient, 'speak'>): Promise<void> {
  try {
    const blob = await api.speak(text)
    if (!blob) return browserSpeak(text)
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    await new Promise<void>((resolve) => {
      audio.onended = () => resolve()
      audio.onerror = () => resolve()
      audio.play().catch(() => resolve())
    })
    URL.revokeObjectURL(url)
  } catch {
    return browserSpeak(text)
  }
}
