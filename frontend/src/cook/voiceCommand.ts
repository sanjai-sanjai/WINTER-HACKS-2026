export type VoiceCmd = 'next' | 'back' | 'repeat'

// Latin words need word boundaries ("next" but not "context"); \b does not work around Devanagari, so those match as-is.
const NEXT = /\b(next|aage|agla|aagey)\b|आगे|अगला|नेक्स्ट/
const BACK = /\b(back|peeche|pichla)\b|पीछे|पिछला|बैक/
const REPEAT = /\b(repeat|phir se|dobara)\b|दोबारा|फिर से|रिपीट/

/** Turn what the speech recogniser heard (English, Hinglish or Devanagari) into a cook-along command. */
export function parseVoiceCommand(said: string): VoiceCmd | null {
  const s = said.toLowerCase()
  if (NEXT.test(s)) return 'next'
  if (BACK.test(s)) return 'back'
  if (REPEAT.test(s)) return 'repeat'
  return null
}
