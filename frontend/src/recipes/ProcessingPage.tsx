import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api'
import { PIPELINE_STAGES, type Recipe } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { Button, ButtonLink } from '../ui/Button'
import { Icon } from '../ui/icons'

const POLL_MS = 3000
const STAGE_KEYS: Record<string, string> = {
  TRANSCRIBING: 'processing.stage.listen',
  WATCHING: 'processing.stage.watch',
  WRITING: 'processing.stage.write',
  PHOTOS: 'processing.stage.photos',
  DONE: 'processing.stage.done',
}

function StageMark({ state }: { state: 'done' | 'active' | 'waiting' }) {
  if (state === 'done')
    return (
      <span className="grid h-9 w-9 place-items-center rounded-full bg-leaf text-white">
        <Icon name="check" className="h-5 w-5" strokeWidth={2.6} />
      </span>
    )
  if (state === 'active')
    return (
      <motion.span
        className="block h-9 w-9 rounded-full border-[3.5px] border-ember border-r-transparent"
        animate={{ rotate: 360 }}
        transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
      />
    )
  return <span className="block h-8 w-8 rounded-full border-2 border-line" />
}

function Celebration() {
  const reduce = useReducedMotion()
  if (reduce) return null
  const bits = ['🥕', '✨', '🌶️', '⭐', '🧈', '✨', '🥛', '🌰', '✨', '🍯']
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute text-2xl"
          style={{ left: `${8 + i * 9}%`, top: '45%' }}
          initial={{ y: 0, opacity: 1, scale: 0.5 }}
          animate={{ y: -220 - (i % 3) * 60, x: (i % 2 ? 1 : -1) * (20 + i * 4), opacity: 0, scale: 1.3, rotate: i * 36 }}
          transition={{ duration: 1.8, delay: i * 0.05, ease: 'easeOut' }}
        >
          {b}
        </motion.span>
      ))}
    </div>
  )
}

export function ProcessingPage() {
  const { id = '' } = useParams()
  const t = useT()
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    api.getRecipe(id).then((r) => alive && setRecipe(r)).catch(() => {})
    return () => {
      alive = false
    }
  }, [id, tick])

  useEffect(() => {
    if (recipe && recipe.status !== 'PROCESSING' && recipe.status !== 'UPLOADING') return
    const h = setTimeout(() => setTick((x) => x + 1), POLL_MS)
    return () => clearTimeout(h)
  }, [recipe, tick])

  async function retry() {
    await api.finishRecording(id, { liveNotes: [], liveQA: [], durationSec: 0 })
    setRecipe(null)
    setTick((x) => x + 1)
  }

  const ready = recipe?.status === 'READY'
  const failed = recipe?.status === 'FAILED'
  const current = ready ? PIPELINE_STAGES.length : recipe ? PIPELINE_STAGES.indexOf(recipe.stage) : 0
  const percent = ready ? 100 : Math.round(((current + 0.5) / PIPELINE_STAGES.length) * 100)
  const who = recipe ? `${recipe.teacher.relation}’s ${recipe.dishName}` : ''

  return (
    <main className="relative mx-auto max-w-2xl px-5 pt-3">
      {ready && <Celebration />}
      {ready ? (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <h1 className="font-display text-[2.6rem] font-bold leading-[1.02] sm:text-6xl">{t('processing.ready')}</h1>
          <p className="mt-2 text-lg">{t('processing.readyBody')}</p>
        </motion.div>
      ) : failed ? (
        <div role="alert">
          <h1 className="font-display text-[2.4rem] font-bold leading-[1.05]">{t('processing.failed')}</h1>
          <p className="mt-2 text-lg text-ink-soft">{recipe?.error}</p>
        </div>
      ) : (
        <>
          <h1 className="font-display text-[2.6rem] font-bold leading-[1.02] sm:text-6xl">{t('processing.title')}</h1>
          <p className="mt-2 text-lg">{who && t('processing.who').replace('{who}', who)}</p>
        </>
      )}

      <img src="/art/annapurna-writing.webp" alt="" width={858} height={546} className="mt-4 block w-full select-none" draggable={false} />

      {failed ? (
        <Button className="mt-6 w-full" trail="arrowRight" onClick={retry}>
          {t('processing.retry')}
        </Button>
      ) : (
        <section className="mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-[1.7rem] font-bold">{t('processing.building')}</h2>
            <span className="text-lg">
              {t('processing.stageOf')
                .replace('{n}', String(Math.min(current + 1, PIPELINE_STAGES.length)))
                .replace('{total}', String(PIPELINE_STAGES.length))}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={t('processing.building')}
            className="mt-2 h-7 overflow-hidden rounded-full bg-ember-wash"
          >
            <motion.div
              className="flex h-full items-center justify-end rounded-full bg-gradient-to-r from-ember to-ember-hi pr-3 text-sm font-semibold text-white"
              initial={false}
              animate={{ width: `${Math.max(percent, 12)}%` }}
              transition={{ duration: 0.8 }}
            >
              {percent}%
            </motion.div>
          </div>

          <ol className="mt-5 pl-6">
            {PIPELINE_STAGES.map((s, i) => {
              const state = i < current ? 'done' : i === current ? 'active' : 'waiting'
              return (
                <li key={s} data-state={state} className="relative flex gap-5 pb-5 last:pb-0">
                  {i < PIPELINE_STAGES.length - 1 && <span aria-hidden className="absolute left-[17px] top-10 h-[calc(100%-2.75rem)] w-px bg-line" />}
                  <span className="grid w-9 shrink-0 place-items-center">
                    <StageMark state={state} />
                  </span>
                  <span>
                    <span className={`block text-xl font-semibold ${state === 'active' ? 'text-ember' : ''}`}>{t(STAGE_KEYS[s])}</span>
                    <span className="block text-ink-soft">{t(`${STAGE_KEYS[s]}.sub`)}</span>
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <div className="mt-6 border-t border-line/70 pt-5">
        {ready ? (
          <ButtonLink to={`/recipes/${id}`} icon="book" trail="arrowRight" className="w-full">
            {t('processing.view')}
          </ButtonLink>
        ) : (
          <>
            <p className="text-center text-lg">{t('processing.comeBack')}</p>
            <ButtonLink to="/recipes" variant="outline" icon="books" className="mt-4 w-full justify-center">
              {t('processing.toRecipes')}
            </ButtonLink>
          </>
        )}
      </div>
    </main>
  )
}
