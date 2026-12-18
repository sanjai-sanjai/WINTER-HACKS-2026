import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Step } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { useRecipe } from '../recipes/useRecipe'
import { AskNaniPanel } from './AskNaniPanel'
import { TranslatingChip } from '../recipes/TranslatingChip'

const PAPER =
  'bg-paper bg-[repeating-linear-gradient(transparent,transparent_31px,rgba(94,125,58,0.13)_31px,rgba(94,125,58,0.13)_32px)] shadow-[inset_0_0_80px_rgba(139,90,43,0.18),0_20px_40px_-20px_rgba(43,29,20,0.45)]'

function StepClip({ src, step, onClose }: { src: string; step: Step; onClose(): void }) {
  const t = useT()
  const ref = useRef<HTMLVideoElement | null>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const seek = () => {
      v.currentTime = step.startSec
      Promise.resolve().then(() => v.play()).catch(() => {})
    }
    const clamp = () => v.currentTime >= step.endSec && v.pause()
    v.addEventListener('loadedmetadata', seek)
    v.addEventListener('timeupdate', clamp)
    return () => {
      v.removeEventListener('loadedmetadata', seek)
      v.removeEventListener('timeupdate', clamp)
    }
  }, [step])
  return (
    <div role="dialog" aria-modal aria-label={`${t('book.step')} ${step.index}`} className="fixed inset-0 z-50 grid place-items-center bg-night/85 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <video ref={ref} data-testid="step-clip" src={src} controls playsInline className="w-full rounded-2xl bg-black" />
        <button onClick={onClose} className="mt-3 w-full rounded-full bg-cream py-3 font-semibold text-ink">
          {t('book.close')}
        </button>
      </div>
    </div>
  )
}

export function RecipeBookPage() {
  const { id = '' } = useParams()
  const t = useT()
  const { recipe, error, loading, replace } = useRecipe(id)
  const [clip, setClip] = useState<Step | null>(null)

  if (error) return <p className="p-10 text-center text-chilli">{t('recipe.notFound')}</p>
  if (!recipe) return <div className="mx-auto mt-8 h-96 max-w-3xl animate-pulse rounded-3xl bg-saffron/10" />

  return (
    <main className="mx-auto max-w-3xl px-3 py-6 sm:px-5">
      <TranslatingChip show={loading} />
      <Link to={`/recipes/${recipe.id}`} className="text-sm font-medium text-chilli hover:underline">
        ← {recipe.dishName}
      </Link>

      {/* Cover page */}
      <motion.header
        initial={{ rotateY: -12, opacity: 0 }}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={{ transformPerspective: 1200, transformOrigin: 'left center' }}
        className={`mt-3 rounded-r-3xl rounded-l-md border-l-[10px] border-chilli px-6 py-8 text-center ${PAPER}`}
      >
        <p className="font-hand text-lg text-ink/60">{t('book.from')}</p>
        <h1 className="font-display text-4xl leading-tight text-chilli sm:text-5xl">{recipe.dishName}</h1>
        <div className="mt-4 flex items-center justify-center gap-3">
          <img src={recipe.teacher.photoUrl} alt={recipe.teacher.name} className="h-14 w-14 rounded-full object-cover ring-4 ring-turmeric" />
          <p className="font-hand text-xl text-ink/80">
            {recipe.teacher.relation} — {recipe.teacher.name}
          </p>
        </div>
        <p className="mx-auto mt-4 max-w-prose font-hand text-lg leading-8 text-ink/80">{recipe.description}</p>
      </motion.header>

      {/* Ingredients page */}
      <section className={`mt-6 rounded-3xl px-6 py-6 ${PAPER}`}>
        <h2 id="ingredients" className="font-display text-3xl text-chilli">
          {t('book.ingredients')}
        </h2>
        <ul aria-labelledby="ingredients" className="mt-3 divide-y divide-dashed divide-saffron/30">
          {recipe.ingredients.map((ing) => (
            <li key={ing.name} className="flex flex-wrap items-baseline gap-x-3 py-2.5">
              <span className="font-hand text-xl text-ink">{ing.name}</span>
              <span className="ml-auto font-semibold text-chilli">{ing.quantity}</span>
              {ing.isEstimate && (
                <span className="rounded-full bg-turmeric/25 px-2 py-0.5 text-xs font-semibold text-ink/70">≈ {t('book.estimate')}</span>
              )}
              {ing.originalWords && <span className="w-full text-sm italic text-ink/55">“{ing.originalWords}”</span>}
            </li>
          ))}
        </ul>
      </section>

      {/* Steps */}
      <h2 className="mt-10 text-center font-display text-3xl text-chilli">{t('book.method')}</h2>
      <div className="mt-4 space-y-8">
        {recipe.steps.map((s, i) => (
          <motion.article
            key={s.index}
            aria-label={`${t('book.step')} ${s.index}`}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            className={`grid gap-5 rounded-3xl px-5 py-6 sm:grid-cols-[minmax(0,15rem)_1fr] ${PAPER}`}
          >
            <figure className={`relative mx-auto w-full max-w-xs bg-white p-2 pb-8 shadow-lg ${i % 2 ? 'rotate-2' : '-rotate-2'}`}>
              <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[-4deg] bg-turmeric/60" />
              <img src={s.frameUrl} alt={s.visualCue} className="aspect-[4/3] w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-1.5 text-center font-hand text-sm text-ink/70">{s.visualCue}</figcaption>
            </figure>
            <div>
              <p className="font-display text-xl text-saffron">
                {t('book.step')} {s.index}
              </p>
              <p className="mt-1 font-hand text-xl leading-8 text-ink">{s.instruction}</p>
              {s.originalWords && (
                <blockquote className="mt-3 border-l-4 border-turmeric pl-3 font-hand text-lg italic text-ink/70">
                  “{s.originalWords}” <span className="not-italic text-ink/50">— {recipe.teacher.relation}</span>
                </blockquote>
              )}
              {recipe.videoUrl && (
                <button
                  onClick={() => setClip(s)}
                  className="mt-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-chilli ring-1 ring-saffron/40 hover:bg-saffron/10"
                >
                  ▶ {t('book.watch')}
                </button>
              )}
            </div>
          </motion.article>
        ))}
      </div>

      <div className="mt-10">
        <AskNaniPanel recipe={recipe} onUpdated={replace} />
      </div>

      <Link
        to={`/recipes/${recipe.id}/cook`}
        className="mt-8 flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-saffron to-chilli px-6 py-5 text-lg font-semibold text-white shadow-lg"
      >
        👩‍🍳 {t('recipe.startCooking')}
      </Link>

      {clip && <StepClip src={recipe.videoUrl} step={clip} onClose={() => setClip(null)} />}
    </main>
  )
}
