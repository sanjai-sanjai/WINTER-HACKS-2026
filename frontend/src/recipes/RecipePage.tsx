import { Link, useParams } from 'react-router-dom'
import { useT } from '../i18n/LanguageProvider'
import { useRecipe } from './useRecipe'
import { TranslatingChip } from './TranslatingChip'

export function RecipePage() {
  const { id = '' } = useParams()
  const t = useT()
  const { recipe, error, loading } = useRecipe(id)

  if (error) return <p className="p-10 text-center text-chilli">{t('recipe.notFound')}</p>
  if (!recipe) return <div className="mx-auto mt-8 h-96 max-w-3xl animate-pulse rounded-3xl bg-saffron/10" />

  return (
    <main className={`mx-auto max-w-3xl pb-10 transition-opacity ${loading ? 'opacity-60' : ''}`}>
      <TranslatingChip show={loading && !!recipe} />
      <div className="relative aspect-[4/3] overflow-hidden sm:mt-6 sm:aspect-[16/9] sm:rounded-3xl">
        <img src={recipe.heroImageUrl} alt={recipe.dishName} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 pb-10">
          <h1 className="font-display text-4xl leading-tight text-cream sm:text-5xl">{recipe.dishName}</h1>
          <p className="mt-1 text-cream/80">
            {recipe.steps.length} {t('recipe.steps')} · {recipe.ingredients.length} {t('recipe.ingredients')}
          </p>
        </div>
      </div>

      <div className="px-5">
        <section aria-label={t('recipe.whoTold')} className="-mt-6 relative flex items-center gap-4 rounded-3xl bg-white p-4 shadow-xl ring-1 ring-saffron/15">
          <img src={recipe.teacher.photoUrl} alt={recipe.teacher.name} className="h-20 w-20 rounded-full object-cover ring-4 ring-turmeric" />
          <div>
            <p className="text-sm text-ink/60">{t('recipe.whoTold')}</p>
            <p className="font-display text-2xl text-chilli">{recipe.teacher.name}</p>
            <p className="text-ink/70">{recipe.teacher.relation}</p>
          </div>
        </section>

        <p className="mt-6 text-lg leading-relaxed text-ink/85">{recipe.description}</p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link
            to={`/recipes/${recipe.id}/book`}
            className="flex items-center justify-center gap-2 rounded-3xl bg-paper px-6 py-5 text-lg font-semibold text-chilli ring-2 ring-saffron/40 transition hover:bg-saffron/10 active:scale-95"
          >
            📖 {t('recipe.viewNote')}
          </Link>
          <Link
            to={`/recipes/${recipe.id}/cook`}
            className="flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-saffron to-chilli px-6 py-5 text-lg font-semibold text-white shadow-lg shadow-saffron/30 transition hover:brightness-110 active:scale-95"
          >
            👩‍🍳 {t('recipe.startCooking')}
          </Link>
        </div>

        {recipe.openQuestions.length > 0 && (
          <p className="mt-5 rounded-2xl bg-turmeric/15 px-4 py-3 text-sm text-ink/80">
            💬 {recipe.openQuestions.length} {t('recipe.openQuestions')}
          </p>
        )}
      </div>
    </main>
  )
}
