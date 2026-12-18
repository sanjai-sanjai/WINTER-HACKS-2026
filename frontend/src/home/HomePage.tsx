import { motion, useReducedMotion } from 'framer-motion'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AnnapurnaAvatar } from '../annapurna/AnnapurnaAvatar'
import { useT } from '../i18n/LanguageProvider'

function Snow() {
  const reduce = useReducedMotion()
  const flakes = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: (i * 37) % 100,
        size: 2 + ((i * 7) % 4),
        delay: (i * 0.7) % 9,
        duration: 9 + ((i * 3) % 7),
      })),
    [],
  )
  if (reduce) return null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {flakes.map((f, i) => (
        <motion.span
          key={i}
          className="absolute top-0 rounded-full bg-white/70"
          style={{ left: `${f.left}%`, width: f.size, height: f.size }}
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: '110vh', opacity: [0, 1, 1, 0], x: [0, 12, -8, 6] }}
          transition={{ duration: f.duration, delay: f.delay, repeat: Infinity, ease: 'linear' }}
        />
      ))}
    </div>
  )
}

/** The glowing kadhai with rising steam — the one orchestrated moment on the page. */
function Kadhai() {
  const reduce = useReducedMotion()
  return (
    <div aria-hidden className="relative h-32 w-48 sm:h-48 sm:w-72">
      {[0, 1, 2].map((i) => (
        <motion.svg
          key={i}
          viewBox="0 0 40 120"
          className="absolute bottom-20 w-7 text-white/60 sm:bottom-28 sm:w-8"
          style={{ left: `${30 + i * 18}%` }}
          initial={{ opacity: 0, y: 10 }}
          animate={reduce ? { opacity: 0.5 } : { opacity: [0, 0.7, 0], y: [10, -40] }}
          transition={{ duration: 4, delay: 0.6 + i * 1.1, repeat: Infinity, ease: 'easeOut' }}
        >
          <path d="M20 118 C0 95 40 80 20 58 C0 36 40 22 20 2" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
        </motion.svg>
      ))}
      <div className="absolute inset-x-6 bottom-10 h-16 rounded-full bg-marigold/50 blur-2xl" />
      <svg viewBox="0 0 280 120" className="absolute inset-x-0 bottom-0">
        <path d="M14 40 Q140 150 266 40 Z" fill="#2B1D14" />
        <path d="M30 40 Q140 128 250 40 Z" fill="#E8892B" />
        <ellipse cx="140" cy="44" rx="112" ry="14" fill="#F2A007" />
        <path d="M2 40 h18 M260 40 h18" stroke="#2B1D14" strokeWidth="10" strokeLinecap="round" />
        <path d="M80 116 Q140 92 200 116" stroke="#B83A2E" strokeWidth="8" fill="none" opacity=".6" />
      </svg>
    </div>
  )
}

const STEPS = [
  { icon: '🎥', title: 'home.how.1.title', body: 'home.how.1.body' },
  { icon: '📖', title: 'home.how.2.title', body: 'home.how.2.body' },
  { icon: '👩‍🍳', title: 'home.how.3.title', body: 'home.how.3.body' },
]

export function HomePage() {
  const t = useT()
  return (
    <main>
      <section className="relative overflow-hidden bg-night text-cream">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_85%,rgba(242,160,7,0.35),transparent_60%)]" />
        <Snow />
        <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-8 px-5 pb-14 pt-10 sm:grid-cols-[1.1fr_1fr] sm:pb-20 sm:pt-16">
          <div className="text-center sm:text-left">
            <h1 className="font-display text-[2.6rem] leading-[1.05] text-marigold sm:text-6xl">{t('home.title')}</h1>
            <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed text-cream/85 sm:mx-0">{t('home.lede')}</p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
              <Link
                to="/record"
                className="rounded-full bg-marigold px-7 py-4 text-lg font-semibold text-night shadow-[0_0_40px_-6px_rgba(242,160,7,0.8)] transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-cream/60 active:scale-95"
              >
                🎥 {t('home.cta.record')}
              </Link>
              <Link
                to="/recipes"
                className="rounded-full px-5 py-3 font-medium text-cream/90 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cream/60"
              >
                {t('home.cta.saved')}
              </Link>
            </div>
          </div>
          <div className="flex items-end justify-center gap-2">
            <AnnapurnaAvatar mood="happy" size="lg" className="-mr-8 mb-4 h-36! w-36! sm:-mr-10 sm:mb-6 sm:h-60! sm:w-60!" />
            <Kadhai />
          </div>
        </div>
        <svg aria-hidden viewBox="0 0 1440 60" preserveAspectRatio="none" className="relative block h-8 w-full text-cream">
          <path d="M0 60 V30 Q360 0 720 30 T1440 30 V60 Z" fill="currentColor" />
        </svg>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12">
        <h2 className="text-center font-display text-3xl text-chilli">{t('home.how.title')}</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border-2 border-dashed border-saffron/40 bg-white/70 p-6">
              <span className="absolute -top-4 left-6 grid h-8 w-8 place-items-center rounded-full bg-chilli font-display text-cream">
                {i + 1}
              </span>
              <div className="text-3xl" aria-hidden>
                {s.icon}
              </div>
              <h3 className="mt-2 text-lg font-semibold">{t(s.title)}</h3>
              <p className="mt-1 leading-relaxed text-ink/75">{t(s.body)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 text-center font-hand text-xl text-cardamom">{t('home.winter')}</p>
      </section>
    </main>
  )
}
