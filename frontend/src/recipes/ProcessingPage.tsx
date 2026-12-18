import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnnapurnaAvatar } from '../annapurna/AnnapurnaAvatar'
import { api } from '../api'
import { PIPELINE_STAGES, type Recipe } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { Button } from '../ui/Button'

const POLL_MS = 3000
const STAGE_KEYS: Record<string, string> = {
  TRANSCRIBING: 'processing.stage.listen',
  WATCHING: 'processing.stage.watch',
  WRITING: 'processing.stage.write',
  PHOTOS: 'processing.stage.photos',
  DONE: 'processing.stage.done',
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
  const current = recipe ? PIPELINE_STAGES.indexOf(recipe.stage) : 0

  return (
    <main className="relative mx-auto flex max-w-lg flex-col items-center px-5 py-10 text-center">
      {ready && <Celebration />}
      <AnnapurnaAvatar mood={ready ? 'happy' : failed ? 'thinking' : 'thinking'} size="lg" className="h-40! w-40!" />
      {ready ? (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4">
          <h1 className="font-display text-3xl text-chilli">{t('processing.ready')}</h1>
          <p className="mt-2 text-ink/75">{t('processing.readyBody')}</p>
          <Link
            to={`/recipes/${id}`}
            className="mt-6 inline-flex rounded-full bg-gradient-to-r from-saffron to-chilli px-7 py-4 text-lg font-semibold text-white shadow-lg"
          >
            📖 {t('processing.view')}
          </Link>
        </motion.div>
      ) : failed ? (
        <div className="mt-4" role="alert">
          <h1 className="font-display text-3xl text-chilli">{t('processing.failed')}</h1>
          <p className="mt-2 text-ink/80">{recipe?.error}</p>
          <Button className="mt-6" onClick={retry}>
            {t('processing.retry')}
          </Button>
        </div>
      ) : (
        <>
          <h1 className="mt-4 font-display text-3xl text-chilli">{t('processing.title')}</h1>
          <p className="mt-1 text-ink/70">{t('processing.body')}</p>
        </>
      )}

      {!failed && (
        <ol className="mt-8 w-full space-y-2 text-left">
          {PIPELINE_STAGES.map((s, i) => {
            const state = ready || i < current ? 'done' : i === current ? 'active' : 'waiting'
            return (
              <li
                key={s}
                data-state={state}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition ${
                  state === 'active' ? 'bg-white shadow-md ring-2 ring-saffron/40' : state === 'done' ? 'bg-cardamom/10' : 'bg-white/50 text-ink/50'
                }`}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full text-sm">
                  {state === 'done' ? '✅' : state === 'active' ? (
                    <motion.span
                      className="block h-4 w-4 rounded-full border-2 border-saffron border-t-transparent"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                    />
                  ) : '○'}
                </span>
                {t(STAGE_KEYS[s])}
              </li>
            )
          })}
        </ol>
      )}
    </main>
  )
}
