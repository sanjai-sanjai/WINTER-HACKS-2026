import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useLang, useT } from '../i18n/LanguageProvider'
import { LANGUAGES, isLangCode } from '../i18n/languages'
import { Icon, type IconName } from '../ui/icons'

const TABS: { to: string; key: string; icon: IconName; end: boolean }[] = [
  { to: '/', key: 'nav.home', icon: 'home', end: true },
  { to: '/record', key: 'nav.record', icon: 'camera', end: false },
  { to: '/recipes', key: 'nav.saved', icon: 'books', end: false },
]

/** "andaaz se." — lowercase serif with an ember full stop. */
export function Wordmark({ tone = 'ink' }: { tone?: 'ink' | 'light' }) {
  const t = useT()
  return (
    <span aria-label={t('app.name')} className={`font-display text-[1.7rem] font-bold leading-none ${tone === 'light' ? 'text-white' : 'text-ink'}`}>
      <span aria-hidden>andaaz se</span>
      <span aria-hidden className="text-ember-hi">.</span>
    </span>
  )
}

/** Globe + language code; a native select sits on top so phones get their own picker. */
export function LanguagePicker({ tone = 'ink' }: { tone?: 'ink' | 'light' }) {
  const t = useT()
  const { lang, setLang } = useLang()
  return (
    <label className={`relative flex items-center gap-2 rounded-full px-2 py-1.5 ${tone === 'light' ? 'text-white' : 'text-ink'}`}>
      <Icon name="globe" className="h-7 w-7" />
      <span className="text-lg font-medium uppercase tracking-wide">{lang}</span>
      <select
        aria-label={t('nav.language')}
        value={lang}
        onChange={(e) => isLangCode(e.target.value) && setLang(e.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.native} · {l.english}
          </option>
        ))}
      </select>
    </label>
  )
}

export function BackButton({ tone = 'ink', fallback = '/' }: { tone?: 'ink' | 'light'; fallback?: string }) {
  const t = useT()
  const navigate = useNavigate()
  return (
    <button
      type="button"
      aria-label={t('nav.back')}
      onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(fallback))}
      className={`-ml-1.5 grid h-10 w-10 place-items-center rounded-full ${tone === 'light' ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-ink/5'}`}
    >
      <Icon name="arrowLeft" className="h-7 w-7" />
    </button>
  )
}

export function NavBar() {
  const t = useT()
  const { pathname } = useLocation()
  return (
    <>
      <header className="sticky top-0 z-40 bg-blush/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-5 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
          {pathname !== '/' && <BackButton />}
          <NavLink to="/" className="rounded-lg">
            <Wordmark />
          </NavLink>
          <div className="ml-auto">
            <LanguagePicker />
          </div>
        </div>
      </header>
      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line/60 bg-blush-2/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-2xl justify-around">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `relative flex flex-1 flex-col items-center gap-0.5 pb-3 pt-2.5 text-[0.95rem] font-medium transition-colors ${
                  isActive ? 'text-ember' : 'text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={tab.icon} className="h-7 w-7" />
                  {t(tab.key)}
                  {isActive && <span aria-hidden className="absolute bottom-1 h-[3px] w-16 rounded-full bg-ember" />}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  )
}
