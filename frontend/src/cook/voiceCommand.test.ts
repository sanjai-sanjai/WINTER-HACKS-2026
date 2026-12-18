import { parseVoiceCommand } from './voiceCommand'

describe('parseVoiceCommand', () => {
  it('understands English and romanised Hindi', () => {
    expect(parseVoiceCommand('okay next')).toBe('next')
    expect(parseVoiceCommand('Aage chalo')).toBe('next')
    expect(parseVoiceCommand('go back')).toBe('back')
    expect(parseVoiceCommand('phir se bolo')).toBe('repeat')
  })
  it('understands Hindi written in Devanagari, as hi-IN speech recognition returns it', () => {
    expect(parseVoiceCommand('आगे')).toBe('next')
    expect(parseVoiceCommand('अगला स्टेप')).toBe('next')
    expect(parseVoiceCommand('नेक्स्ट')).toBe('next')
    expect(parseVoiceCommand('पीछे जाओ')).toBe('back')
    expect(parseVoiceCommand('दोबारा बताओ')).toBe('repeat')
    expect(parseVoiceCommand('फिर से')).toBe('repeat')
  })
  it('ignores ordinary talk', () => {
    expect(parseVoiceCommand('the halwa smells lovely')).toBeNull()
    expect(parseVoiceCommand('दूध डालो')).toBeNull()
  })
})
