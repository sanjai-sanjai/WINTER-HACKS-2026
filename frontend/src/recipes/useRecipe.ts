import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import type { Recipe } from '../api/types'
import { useLang } from '../i18n/LanguageProvider'

/** Loads a recipe in the current UI language and reloads when the language changes. */
export function useRecipe(id: string) {
  const { lang } = useLang()
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    api
      .getRecipe(id, lang)
      .then((r) => alive && (setRecipe(r), setError(false)))
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [id, lang])

  const replace = useCallback((r: Recipe) => setRecipe(r), [])
  return { recipe, error, loading, replace }
}
