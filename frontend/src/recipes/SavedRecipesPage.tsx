import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnnapurnaAvatar } from '../annapurna/AnnapurnaAvatar'
import { api } from '../api'
import type { RecipeSummary } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { ButtonLink } from '../ui/Button'
import { Icon } from '../ui/icons'

function RecipeCard({ r }: { r: RecipeSummary }) {
  const t = useT()
  const busy = r.status === 'PROCESSING' || r.status === 'UPLOADING'
  return (
    <li>
      <Link
        to={busy ? `/recipes/${r.id}/processing` : `/recipes/${r.id}`}
        aria-label={r.dishName}
        className="group block h-full overflow-hidden rounded-2xl border-[1.5px] border-line/80 bg-paper transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(90,40,10,0.5)]"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-ember-wash">
          {r.heroImageUrl && (
            <img src={r.heroImageUrl} alt="" className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.04] ${busy ? 'opacity-40 blur-[2px]' : ''}`} />
          )}
          {busy && <span className="absolute inset-0 grid place-items-center px-2 text-center font-semibold text-ember">{t('saved.processing')}</span>}
          {r.status === 'FAILED' && (
            <span className="absolute left-2 top-2 rounded-full bg-ember px-2.5 py-1 text-xs font-semibold text-white">{t('saved.failed')}</span>
          )}
        </div>
        <div className="px-3 pb-3 pt-2.5 sm:px-4">
          <h2 className="font-display text-[1.35rem] font-bold leading-tight sm:text-2xl">{r.dishName}</h2>
          <div className="mt-2 flex items-center gap-2.5">
            {r.teacher.photoUrl ? (
              <img src={r.teacher.photoUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover sm:h-12 sm:w-12" />
            ) : (
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ember-wash font-display text-lg text-ember">{r.teacher.name.charAt(0)}</span>
            )}
            <p className="min-w-0 truncate text-[0.95rem] sm:text-base">
              {r.teacher.relation} · {r.teacher.name}
            </p>
          </div>
        </div>
      </Link>
    </li>
  )
}

export function SavedRecipesPage() {
  const t = useT()
  const [recipes, setRecipes] = useState<RecipeSummary[] | null>(null)
  const [query, setQuery] = useState('')
  const [cook, setCook] = useState<string | null>(null)

  useEffect(() => {
    api.listRecipes().then(setRecipes).catch(() => setRecipes([]))
  }, [])

  const cooks = useMemo(() => [...new Set((recipes ?? []).map((r) => r.teacher.relation))], [recipes])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (recipes ?? []).filter(
      (r) =>
        (!cook || r.teacher.relation === cook) &&
        (!q || [r.dishName, r.teacher.name, r.teacher.relation].some((s) => s.toLowerCase().includes(q))),
    )
  }, [recipes, query, cook])

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border-[1.5px] px-5 py-2 text-lg transition ${
      active ? 'border-ember bg-ember font-medium text-white' : 'border-ember/60 bg-paper/60 text-ink hover:bg-paper'
    }`

  return (
    <main className="mx-auto max-w-2xl px-4 pt-3 sm:px-5 lg:max-w-4xl">
      <h1 className="px-1 font-display text-[2.6rem] font-bold leading-[1.02] sm:text-6xl">{t('saved.title')}</h1>
      <p className="mt-2 px-1 text-lg">{t('saved.lede')}</p>

      {recipes === null ? (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-ember-wash/60" />
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-5 text-center">
          <AnnapurnaAvatar mood="idle" size="md" />
          <p className="max-w-sm text-lg">{t('saved.empty')}</p>
          <ButtonLink to="/record" icon="camera" trail="arrowRight" className="w-full max-w-sm">
            {t('home.cta.record')}
          </ButtonLink>
        </div>
      ) : (
        <>
          <label className="mt-6 flex items-center gap-3 rounded-2xl border-[1.5px] border-ember/60 bg-paper/70 px-4 py-3 focus-within:border-ember">
            <Icon name="search" className="h-7 w-7 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('saved.search')}
              aria-label={t('saved.search')}
              className="w-full bg-transparent text-lg outline-none placeholder:text-ink/45"
            />
          </label>
          {cooks.length > 1 && (
            <div className="-mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-1">
              <button type="button" aria-pressed={!cook} onClick={() => setCook(null)} className={chip(!cook)}>
                {t('saved.all')}
              </button>
              {cooks.map((c) => (
                <button key={c} type="button" aria-pressed={cook === c} onClick={() => setCook(cook === c ? null : c)} className={chip(cook === c)}>
                  {c}
                </button>
              ))}
            </div>
          )}
          {shown.length === 0 ? (
            <p className="mt-10 text-center text-lg text-ink-soft">{t('saved.noMatch')}</p>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {shown.map((r) => (
                <RecipeCard key={r.id} r={r} />
              ))}
            </ul>
          )}
          <ButtonLink to="/record" variant="outline" icon="plus" className="mt-6 w-full justify-center">
            {t('saved.recordAnother')}
          </ButtonLink>
        </>
      )}
    </main>
  )
}
