import { NavLink } from 'react-router-dom'
import { useLang, useT } from '../i18n/LanguageProvider'
import { LANGUAGES, isLangCode } from '../i18n/languages'

const LINKS = [
  { to: '/', key: 'nav.home', icon: '🏠', end: true },
  { to: '/record', key: 'nav.record', icon: '🎥', end: false },
  { to: '/recipes', key: 'nav.saved', icon: '📖', end: false },
]

function LanguageSelect() {
  const t = useT()
  const { lang, setLang } = useLang()
  return (
    <label className="flex items-center gap-1 text-sm">
      <span aria-hidden>🌐</span>
      <span className="sr-only">{t('nav.language')}</span>
      <select
        aria-label={t('nav.language')}
        value={lang}
        onChange={(e) => isLangCode(e.target.value) && setLang(e.target.value)}
        className="rounded-full border border-saffron/40 bg-cream px-3 py-1.5 font-medium text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.native}
          </option>
        ))}
      </select>
    </label>
  )
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-colors ${
    isActive ? 'bg-saffron text-white shadow-sm' : 'text-ink/80 hover:bg-saffron/10'
  }`

export function NavBar() {
  const t = useT()
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-saffron/15 bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <NavLink to="/" className="flex items-center gap-2" aria-label={t('app.name')}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-saffron to-chilli text-lg text-white shadow">
              🪔
            </span>
            <span className="font-display text-2xl text-chilli">{t('app.name')}</span>
          </NavLink>
          <nav className="hidden items-center gap-1 sm:flex">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
                <span aria-hidden>{l.icon}</span>
                {t(l.key)}
              </NavLink>
            ))}
          </nav>
          <LanguageSelect />
        </div>
      </header>
      {/* Bottom tab bar on phones */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-saffron/15 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium ${
                isActive ? 'text-chilli' : 'text-ink/60'
              }`
            }
          >
            <span aria-hidden className="text-xl">
              {l.icon}
            </span>
            {t(l.key)}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
