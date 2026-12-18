import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ANNAPURNA_FACE } from '../annapurna/AnnapurnaAvatar'
import { useT } from '../i18n/LanguageProvider'
import { useRecipe } from '../recipes/useRecipe'
import { ButtonLink } from '../ui/Button'
import { Icon } from '../ui/icons'

/** "Before we start cooking": tick off ingredients, then open the live cook-along. */
export function PrepPage() {
  const { id = '' } = useParams()
  const t = useT()
  const { recipe, error } = useRecipe(id)
  const [have, setHave] = useState<Set<number>>(new Set())

  if (error) return <p className="p-10 text-center text-lg text-ember">{t('recipe.notFound')}</p>
  if (!recipe) return <div className="mx-5 mt-4 h-96 animate-pulse rounded-3xl bg-ember-wash/60 sm:mx-auto sm:max-w-2xl" />

  const total = recipe.ingredients.length
  const toggle = (i: number) =>
    setHave((s) => {
      const n = new Set(s)
      if (n.has(i)) n.delete(i)
      else n.add(i)
      return n
    })

  return (
    <main className="mx-auto max-w-2xl px-4 pt-2 sm:px-5">
      <h1 className="font-display text-[2.45rem] font-bold leading-[1.02] sm:text-6xl">{t('prep.title')}</h1>
      <p className="mt-1.5 text-lg">
        {recipe.dishName} · {t('prep.whose').replace('{relation}', recipe.teacher.relation)}
      </p>

      <div className="mt-5 flex items-center gap-4 rounded-full bg-ember-wash/70 py-2 pl-2 pr-6">
        <img src={ANNAPURNA_FACE} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover" />
        <span aria-hidden className="h-12 w-px bg-ember/50" />
        <p className="text-lg italic sm:text-xl">{t('prep.annapurna')}</p>
      </div>

      <section className="mt-6" aria-labelledby="prep-ingredients">
        <div className="flex items-center gap-3">
          <Icon name="bowl" className="h-10 w-10 text-ember" />
          <h2 id="prep-ingredients" className="font-display text-[2rem] font-bold">
            {t('book.ingredients')}
          </h2>
          <span className="ml-auto text-lg font-medium text-leaf">
            {t('prep.ready').replace('{n}', String(have.size)).replace('{total}', String(total))}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={have.size}
          aria-labelledby="prep-ingredients"
          className="mt-2 h-2 overflow-hidden rounded-full bg-line/60"
        >
          <div className="h-full rounded-full bg-ember transition-all duration-500" style={{ width: `${(have.size / Math.max(total, 1)) * 100}%` }} />
        </div>
        <ul className="mt-1 divide-y divide-line/70">
          {recipe.ingredients.map((ing, i) => (
            <li key={ing.name}>
              <label className="flex cursor-pointer items-center gap-4 py-3.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-lg">
                    <span className="font-semibold">{ing.name}</span> · {ing.quantity}
                  </span>
                  {ing.isEstimate && <span className="block text-sm italic text-ink-soft">{t('book.estimate')}</span>}
                </span>
                <input type="checkbox" checked={have.has(i)} onChange={() => toggle(i)} aria-label={ing.name} className="peer sr-only" />
                <span
                  aria-hidden
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ember/70 text-transparent transition peer-checked:border-leaf peer-checked:bg-leaf peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-ember/30"
                >
                  <Icon name="check" className="h-6 w-6" strokeWidth={2.6} />
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-5 border-t border-line/70 pt-5" aria-labelledby="prep-steps">
        <div className="flex items-center gap-3">
          <Icon name="list" className="h-9 w-9 text-ember" />
          <h2 id="prep-steps" className="font-display text-[2rem] font-bold">
            {t('prep.preparation')}
          </h2>
        </div>
        <ol className="mt-3 space-y-2.5">
          {['prep.tip.reach', 'prep.tip.phone', 'prep.tip.voice'].map((k, i) => (
            <li key={k} className="flex items-start gap-3 text-lg">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ember text-base font-semibold text-white">{i + 1}</span>
              {t(k)}
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-5 border-t border-line/70 pt-4 text-center italic text-ink-soft">{t('prep.hint')}</p>
      <ButtonLink to={`/recipes/${recipe.id}/cook/live`} trail="arrowRight" className="mt-4 w-full justify-center font-display text-2xl!">
        {t('prep.start')}
      </ButtonLink>
    </main>
  )
}
