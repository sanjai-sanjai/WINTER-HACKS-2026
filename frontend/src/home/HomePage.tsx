import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useT } from '../i18n/LanguageProvider'
import { speakText } from '../live/speak'
import { ButtonLink } from '../ui/Button'
import { Icon, type IconName } from '../ui/icons'

const JOURNEY: { icon: IconName; key: string }[] = [
  { icon: 'video', key: 'home.journey.record' },
  { icon: 'preserve', key: 'home.journey.preserve' },
  { icon: 'pot', key: 'home.journey.cook' },
]

/** Hero: the arch illustration, with Annapurna's greeting you can tap to hear. */
function Hero() {
  const t = useT()
  const reduce = useReducedMotion()
  const [speaking, setSpeaking] = useState(false)
  async function greet() {
    setSpeaking(true)
    await speakText(t('home.greetingVoice'), api)
    setSpeaking(false)
  }
  return (
    <div className="relative mx-auto mt-6 w-full max-w-[34rem]">
      <img
        src="/art/annapurna-hero.webp"
        alt={t('home.heroAlt')}
        width={830}
        height={627}
        className="block w-full select-none"
        draggable={false}
      />
      <motion.button
        type="button"
        onClick={greet}
        initial={reduce ? false : { opacity: 0, y: 12, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 20 }}
        className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 items-center gap-3 whitespace-nowrap rounded-full bg-paper px-5 py-3 text-lg shadow-[0_10px_30px_-12px_rgba(90,40,10,0.45)] ring-1 ring-line/60"
      >
        <Icon name="speaker" className={`h-6 w-6 text-ember-hi ${speaking ? 'animate-pulse' : ''}`} />
        {t('home.greeting')}
      </motion.button>
    </div>
  )
}

export function HomePage() {
  const t = useT()
  return (
    <main className="mx-auto max-w-2xl px-5 pt-4">
      <p className="flex items-center gap-4 font-display text-2xl italic text-ember-hi sm:text-[1.7rem]">
        {t('home.eyebrow')}
        <span aria-hidden className="h-px w-20 bg-ember-hi/80" />
      </p>
      <h1 className="mt-3 max-w-[13ch] font-display text-[3.2rem] font-bold leading-[0.98] text-ink sm:text-7xl">{t('home.title')}</h1>
      <p className="mt-4 text-lg leading-snug text-ink sm:text-xl">{t('home.lede')}</p>

      <Hero />

      <div className="mt-14 flex flex-col items-center gap-5">
        <ButtonLink to="/record" icon="camera" trail="arrowRight" className="w-full max-w-[34rem] text-xl">
          {t('home.cta.record')}
        </ButtonLink>
        <Link to="/recipes" className="border-b-[1.5px] border-ember pb-0.5 text-xl font-medium text-ink hover:text-ember">
          {t('home.cta.saved')}
        </Link>
      </div>

      <ol className="mx-auto mt-10 flex max-w-[34rem] items-start justify-between pb-4">
        {JOURNEY.map((j, i) => (
          <li key={j.key} className="contents">
            <span className="flex w-24 flex-col items-center gap-2 text-center text-lg font-medium sm:w-28">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-[radial-gradient(circle,#fde3d3_0%,#fde3d300_70%)] text-ember">
                <Icon name={j.icon} className="h-11 w-11" />
              </span>
              {t(j.key)}
            </span>
            {i < JOURNEY.length - 1 && <Icon aria-hidden name="arrowRight" className="mt-8 h-6 w-6 shrink-0 text-ember/70" />}
          </li>
        ))}
      </ol>
    </main>
  )
}
