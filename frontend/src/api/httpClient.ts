import type { ApiClient } from './client'
import type { CompareResult, CreateRecipeResult, ObserveResponse, Recipe, RecipeSummary } from './types'

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

/** Talks to the Andaaz Se HTTP API (API Gateway + Lambda). */
export function createHttpClient(baseUrl: string): ApiClient {
  const base = baseUrl.replace(/\/+$/, '')

  async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
    const res = await fetch(`${base}${path}`, {
      method: init?.method ?? 'GET',
      headers: init?.body !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new ApiError((data as { error?: string }).error ?? `Request failed (${res.status})`, res.status)
    return data as T
  }

  return {
    createRecipe: (input) => call<CreateRecipeResult>('/recipes', { method: 'POST', body: input }),

    uploadFile: (url, blob, onProgress) =>
      new Promise<void>((resolve, reject) => {
        // XHR (not fetch) so a 10-minute video can show upload progress.
        const xhr = new XMLHttpRequest()
        xhr.open('PUT', url)
        if (blob.type) xhr.setRequestHeader('Content-Type', blob.type)
        xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100))
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new ApiError(`Upload failed (${xhr.status})`, xhr.status)))
        xhr.onerror = () => reject(new ApiError('Upload failed — check your internet', 0))
        xhr.send(blob)
      }),

    finishRecording: async (id, body) => {
      await call(`/recipes/${encodeURIComponent(id)}/finish`, { method: 'POST', body })
    },

    listRecipes: () => call<RecipeSummary[]>('/recipes'),

    getRecipe: (id, lang) => call<Recipe>(`/recipes/${encodeURIComponent(id)}${lang && lang !== 'en' ? `?lang=${lang}` : ''}`),

    observe: (req) => call<ObserveResponse>('/live/observe', { method: 'POST', body: req }),

    speak: async (text) => {
      try {
        const res = await fetch(`${base}/speak`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
        return res.ok ? await res.blob() : null
      } catch {
        return null
      }
    },

    compareStep: (id, stepIndex, photoJpegBase64) =>
      call<CompareResult>(`/recipes/${encodeURIComponent(id)}/steps/${stepIndex}/compare`, { method: 'POST', body: { photoJpegBase64 } }),

    answerQuestions: (id, answers) => call<Recipe>(`/recipes/${encodeURIComponent(id)}/answers`, { method: 'POST', body: { answers } }),
  }
}
