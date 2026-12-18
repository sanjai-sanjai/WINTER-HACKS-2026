import { useParams } from 'react-router-dom'
import { useT } from '../i18n/LanguageProvider'
import { ButtonLink } from '../ui/Button'
import { TranslatingChip } from './TranslatingChip'
import { useRecipe } from './useRecipe'

export function RecipePage() {
  const { id = '' } = useParams()
  const t = useT()
  const { recipe, error, loading } = useRecipe(id)

  if (error) return <p className="p-10 text-center text-lg text-ember">{t('recipe.notFound')}</p>
  if (!recipe) return <div className="mx-5 mt-4 h-96 animate-pulse rounded-2xl bg-ember-wash/60 sm:mx-auto sm:max-w-2xl" />

  // Her own words, as said in the kitchen — the line under her name.
  const herWords = recipe.steps.find((s) => s.originalWords)?.originalWords

  return (
    <main className={`mx-auto max-w-2xl px-4 pt-2 transition-opacity sm:px-5 ${loading ? 'opacity-60' : ''}`}>
      <TranslatingChip show={loading && !!recipe} />
      <div className="overflow-hidden rounded-2xl bg-ember-wash">
        {recipe.heroImageUrl && <img src={recipe.heroImageUrl} alt={recipe.dishName} className="aspect-[3/2] w-full object-cover" />}
      </div>

      <h1 className="mt-5 font-display text-[2.8rem] font-bold leading-[1.02] sm:text-6xl">{recipe.dishName}</h1>

      <h2 className="mt-5 font-display text-[1.6rem] font-bold leading-tight sm:text-3xl">{t('recipe.story')}</h2>
      <p className="mt-2 text-lg leading-relaxed">{recipe.description}</p>

      <section aria-label={t('recipe.whoTold')} className="mt-6 flex items-center gap-5 rounded-2xl border-[1.5px] border-line bg-paper/60 p-4 sm:p-5">
        <img src={recipe.teacher.photoUrl} alt={recipe.teacher.name} className="h-28 w-28 shrink-0 rounded-full object-cover sm:h-32 sm:w-32" />
        <span aria-hidden className="h-20 w-px shrink-0 bg-ember/60" />
        <div className="min-w-0">
          <p className="font-display text-[1.7rem] font-bold leading-tight">{recipe.teacher.name}</p>
          <p className="mt-1 text-lg">
            {recipe.teacher.relation} · {t('recipe.familyCook')}
          </p>
          {herWords && <p className="mt-3 text-lg italic text-ink-soft">“{herWords}”</p>}
        </div>
      </section>

      <div className="mt-5 grid gap-3">
        <ButtonLink to={`/recipes/${recipe.id}/book`} variant="soft" icon="book" trail="chevronRight" className="w-full">
          {t('recipe.viewNote')}
        </ButtonLink>
        <ButtonLink to={`/recipes/${recipe.id}/cook`} icon="pot" trail="arrowRight" className="w-full">
          {t('recipe.startCooking')}
        </ButtonLink>
      </div>

      {recipe.openQuestions.length > 0 && (
        <p className="mt-5 rounded-2xl bg-ghee/70 px-4 py-3 text-ink">
          {recipe.openQuestions.length} {t('recipe.openQuestions')}
        </p>
      )}
    </main>
  )
}
