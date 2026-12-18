import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { isLangCode, type LangCode } from './languages'

type StringTable = Record<string, string>
type Strings = Partial<Record<LangCode, StringTable>>

const STORAGE_KEY = 'andaaz.lang'

// All language files are small, so load them eagerly; generated files appear here automatically.
const files = import.meta.glob<{ default: StringTable }>('./strings/*.json', { eager: true })
const BUNDLED: Strings = Object.fromEntries(
  Object.entries(files).map(([path, mod]) => [path.replace(/^.*\/(\w+)\.json$/, '$1'), mod.default]),
)

interface Ctx {
  lang: LangCode
  setLang(l: LangCode): void
  t(key: string): string
}

const LanguageContext = createContext<Ctx | null>(null)

function readStored(): LangCode | null {
  const v = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
  return isLangCode(v) ? v : null
}

export function LanguageProvider({
  children,
  initialLang,
  strings = BUNDLED,
}: {
  children: ReactNode
  initialLang?: LangCode
  strings?: Strings
}) {
  const [lang, setLangState] = useState<LangCode>(() => initialLang ?? readStored() ?? 'en')
  // Keep <html lang/dir> in step with the language, including a language restored on first load.
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'
  }, [lang])

  const setLang = useCallback((l: LangCode) => {
    setLangState(l)
    localStorage.setItem(STORAGE_KEY, l)
    document.documentElement.lang = l
    document.documentElement.dir = l === 'ur' ? 'rtl' : 'ltr'
  }, [])

  const t = useCallback(
    (key: string) => strings[lang]?.[key] ?? strings.en?.[key] ?? key,
    [strings, lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

function useCtx(): Ctx {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('LanguageProvider missing')
  return ctx
}

export const useT = () => useCtx().t
export function useLang() {
  const { lang, setLang } = useCtx()
  return { lang, setLang }
}
