import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { Step } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { useRecipe } from '../recipes/useRecipe'
import { AskNaniPanel } from './AskNaniPanel'
import { TranslatingChip } from '../recipes/TranslatingChip'
import { ButtonLink } from '../ui/Button'
import { Icon } from '../ui/icons'

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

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
        <button onClick={onClose} className="mt-3 w-full rounded-2xl bg-paper py-3 text-lg font-semibold text-ink">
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
  const [tab, setTab] = useState<'ingredients' | 'method'>('method')

  if (error) return <p className="p-10 text-center text-lg text-ember">{t('recipe.notFound')}</p>
  if (!recipe) return <div className="mx-5 mt-4 h-96 animate-pulse rounded-3xl bg-ember-wash/60 sm:mx-auto sm:max-w-2xl" />

  const tabClass = (on: boolean) =>
    `relative flex flex-1 items-center justify-center gap-3 pb-3 pt-1 font-display text-[1.45rem] font-semibold transition ${
      on ? 'text-ember' : 'text-ink'
    }`

  return (
    <main className="mx-auto max-w-2xl px-3 pt-2 sm:px-5">
      <TranslatingChip show={loading} />
      <motion.article
        aria-label={recipe.dishName}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="paper rounded-[1.75rem] px-4 pb-6 pt-6 shadow-[0_24px_50px_-30px_rgba(90,40,10,0.55)] ring-1 ring-line/50 sm:px-7"
      >
        <header className="flex items-center gap-5">
          <img src={recipe.teacher.photoUrl} alt={recipe.teacher.name} className="h-24 w-24 shrink-0 rounded-full object-cover sm:h-28 sm:w-28" />
          <span aria-hidden className="h-20 w-px shrink-0 bg-ember/60" />
          <div className="min-w-0">
            <h1 className="font-display text-[2.3rem] font-bold leading-[1.02] sm:text-5xl">{recipe.dishName}</h1>
            <p className="mt-1.5 text-lg">
              {t('book.byline').replace('{relation}', recipe.teacher.relation).replace('{name}', recipe.teacher.name)}
            </p>
          </div>
        </header>

        <div role="tablist" aria-label={recipe.dishName} className="mt-6 flex items-stretch border-b border-ember/40">
          <button role="tab" type="button" aria-selected={tab === 'ingredients'} onClick={() => setTab('ingredients')} className={tabClass(tab === 'ingredients')}>
            <Icon name="bowl" className="h-8 w-8" />
            {t('book.ingredients')}
            {tab === 'ingredients' && <span aria-hidden className="absolute -bottom-px left-4 right-4 h-1 rounded-full bg-ember" />}
          </button>
          <span aria-hidden className="my-2 w-px bg-ember/40" />
          <button role="tab" type="button" aria-selected={tab === 'method'} onClick={() => setTab('method')} className={tabClass(tab === 'method')}>
            <Icon name="pot" className="h-8 w-8" />
            {t('book.method')}
            {tab === 'method' && <span aria-hidden className="absolute -bottom-px left-4 right-4 h-1 rounded-full bg-ember" />}
          </button>
        </div>

        {tab === 'ingredients' ? (
          <section role="tabpanel" className="mt-2">
            <h2 id="ingredients" className="sr-only">
              {t('book.ingredients')}
            </h2>
            <ul aria-labelledby="ingredients" className="divide-y divide-line/70">
              {recipe.ingredients.map((ing) => (
                <li key={ing.name} className="py-3.5">
                  <p className="text-lg">
                    <span className="font-semibold">{ing.name}</span> · {ing.quantity}
                  </p>
                  {ing.isEstimate && <p className="text-sm italic text-ink-soft">{t('book.estimate')}</p>}
                  {ing.originalWords && <p className="mt-0.5 font-hand text-xl leading-tight text-ink-soft">“{ing.originalWords}”</p>}
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section role="tabpanel" className="mt-6 space-y-6">
            {recipe.steps.map((s) => (
              <article key={s.index} aria-label={`${t('book.step')} ${s.index}`}>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
                  <div>
                    <div
                      className={`relative overflow-hidden rounded-2xl bg-ember-wash ${recipe.videoUrl ? 'cursor-pointer' : ''}`}
                      onClick={() => recipe.videoUrl && setClip(s)}
                    >
                      <img src={s.frameUrl} alt={s.visualCue} className="aspect-[4/3] w-full object-cover" />
                      {recipe.videoUrl && (
                        <span aria-hidden className="absolute bottom-2.5 left-2.5 grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-black/25 text-white">
                          <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5" fill="currentColor">
                            <path d="M7 4.5v15l12-7.5-12-7.5Z" />
                          </svg>
                        </span>
                      )}
                    </div>
                    {recipe.videoUrl && (
                      <button type="button" onClick={() => setClip(s)} className="mt-2 flex items-center gap-1.5 text-[0.95rem] font-medium text-ember">
                        <Icon name="play" className="h-5 w-5" />
                        <span className="border-b border-ember">
                          {t('book.watch')} · {mmss(s.startSec)}
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="border-l-[1.5px] border-ember/50 pl-4">
                    <p className="font-display text-[1.25rem] font-bold leading-snug sm:text-2xl">
                      <span className="mr-2 text-ember">{String(s.index).padStart(2, '0')}</span>
                      {s.instruction}
                    </p>
                    {s.visualCue && (
                      <p className="mt-2 text-[0.98rem] leading-snug text-ink-soft">
                        {t('book.lookFor')} {s.visualCue}
                      </p>
                    )}
                  </div>
                </div>
                {s.originalWords && (
                  <blockquote className="mt-4 rounded-[1.4rem] bg-ember-wash/70 px-5 py-3">
                    <p className="font-hand text-[1.75rem] leading-tight text-ink">“{s.originalWords}”</p>
                    <footer className="mt-1 text-right italic text-ink-soft">
                      — {t('book.originalWords').replace('{relation}', recipe.teacher.relation)}
                    </footer>
                  </blockquote>
                )}
              </article>
            ))}
          </section>
        )}

        <div className="mt-7 border-t border-line/70 pt-5">
          <AskNaniPanel recipe={recipe} onUpdated={replace} />
        </div>
      </motion.article>

      <ButtonLink to={`/recipes/${recipe.id}/cook`} icon="pot" trail="arrowRight" className="mt-5 w-full">
        {t('recipe.startCooking')}
      </ButtonLink>

      {clip && <StepClip src={recipe.videoUrl} step={clip} onClose={() => setClip(null)} />}
    </main>
  )
}
