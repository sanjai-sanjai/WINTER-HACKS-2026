import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnnapurnaAvatar } from '../annapurna/AnnapurnaAvatar'
import { api } from '../api'
import type { RecipeSummary } from '../api/types'
import { useT } from '../i18n/LanguageProvider'

export function SavedRecipesPage() {
  const t = useT()
  const [recipes, setRecipes] = useState<RecipeSummary[] | null>(null)

  useEffect(() => {
    api.listRecipes().then(setRecipes).catch(() => setRecipes([]))
  }, [])

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <h1 className="font-display text-4xl text-chilli">{t('saved.title')}</h1>
      <p className="mt-1 text-ink/70">{t('saved.lede')}</p>

      {recipes === null ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-3xl bg-saffron/10" />
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <AnnapurnaAvatar mood="idle" size="md" />
          <p className="max-w-sm text-lg text-ink/75">{t('saved.empty')}</p>
          <Link to="/record" className="rounded-full bg-gradient-to-r from-saffron to-chilli px-6 py-3 font-semibold text-white shadow-lg">
            🎥 {t('home.cta.record')}
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((r) => {
            const busy = r.status === 'PROCESSING' || r.status === 'UPLOADING'
            return (
              <li key={r.id}>
                <Link
                  to={busy ? `/recipes/${r.id}/processing` : `/recipes/${r.id}`}
                  aria-label={r.dishName}
                  className="group block overflow-hidden rounded-3xl bg-white shadow-[0_10px_30px_-15px_rgba(184,58,46,0.4)] ring-1 ring-saffron/15 transition hover:-translate-y-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-saffron/40"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-paper">
                    <img src={r.heroImageUrl} alt="" className={`h-full w-full object-cover transition group-hover:scale-105 ${busy ? 'opacity-40 blur-[2px]' : ''}`} />
                    {busy && (
                      <span className="absolute inset-0 grid place-items-center font-semibold text-chilli">⏳ {t('saved.processing')}</span>
                    )}
                    {r.status === 'FAILED' && (
                      <span className="absolute left-3 top-3 rounded-full bg-chilli px-3 py-1 text-xs font-semibold text-white">{t('saved.failed')}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 p-4">
                    <img src={r.teacher.photoUrl} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-turmeric" />
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-xl text-ink">{r.dishName}</h2>
                      <p className="truncate text-sm text-ink/65">
                        {t('saved.taughtBy')} {r.teacher.relation} · {r.teacher.name}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
