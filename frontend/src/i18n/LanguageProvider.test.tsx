import { render, screen, act } from '@testing-library/react'
import { LanguageProvider, useT, useLang } from './LanguageProvider'

function Probe({ k }: { k: string }) {
  const t = useT()
  return <span data-testid="out">{t(k)}</span>
}

let setLangRef: ((l: 'hi') => void) | null = null
function LangGrabber() {
  const { setLang } = useLang()
  setLangRef = setLang
  return null
}

describe('LanguageProvider', () => {
  it('falls back to English then key', () => {
    const strings = { en: { 'nav.home': 'Home' } }
    const { rerender } = render(
      <LanguageProvider initialLang="ta" strings={strings}>
        <Probe k="nav.home" />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('out')).toHaveTextContent('Home')
    rerender(
      <LanguageProvider initialLang="ta" strings={strings}>
        <Probe k="missing.key" />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('out')).toHaveTextContent('missing.key')
  })

  it('uses the selected language when the key exists', () => {
    const strings = { en: { 'nav.home': 'Home' }, hi: { 'nav.home': 'होम' } }
    render(
      <LanguageProvider initialLang="hi" strings={strings}>
        <Probe k="nav.home" />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('out')).toHaveTextContent('होम')
  })

  it('persists language', () => {
    render(
      <LanguageProvider strings={{ en: {} }}>
        <LangGrabber />
      </LanguageProvider>,
    )
    act(() => setLangRef!('hi'))
    expect(localStorage.getItem('andaaz.lang')).toBe('hi')
  })
})

it('applies a saved language to <html lang/dir> on first load', () => {
  localStorage.setItem('andaaz.lang', 'ur')
  render(<LanguageProvider><span /></LanguageProvider>)
  expect(document.documentElement.lang).toBe('ur')
  expect(document.documentElement.dir).toBe('rtl')
})
