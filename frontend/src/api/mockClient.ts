import type { ApiClient } from './client'
import { MOCK_OBSERVATIONS, SAMPLE_RECIPE } from './mockData'
import { PIPELINE_STAGES, type Recipe } from './types'

const STORAGE_KEY = 'andaaz.mock'
const STAGE_MS = 1600 // each fake pipeline stage lasts this long

interface Stored {
  recipes: Recipe[]
  processingStartedAt: Record<string, number>
}

function load(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Stored
  } catch {
    /* fall through to a fresh store */
  }
  return { recipes: [structuredClone(SAMPLE_RECIPE)], processingStartedAt: {} }
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((resolve) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.readAsDataURL(b)
  })

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const delay = () => (import.meta.env.MODE === 'test' ? Promise.resolve() : wait(250))

export function createMockClient(): ApiClient {
  const db = load()
  // Uploaded blobs only live for this page session (object URLs can't be persisted).
  const uploads = new Map<string, string>()
  let observeCount = 0

  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  const find = (id: string) => {
    const r = db.recipes.find((x) => x.id === id)
    if (!r) throw new Error(`Recipe ${id} not found`)
    return r
  }

  function advance(r: Recipe) {
    const started = db.processingStartedAt[r.id]
    if (r.status !== 'PROCESSING' || started === undefined) return
    const idx = Math.min(PIPELINE_STAGES.length - 1, Math.floor((Date.now() - started) / STAGE_MS))
    r.stage = PIPELINE_STAGES[idx]
    if (r.stage === 'DONE') {
      r.status = 'READY'
      delete db.processingStartedAt[r.id]
    }
    save()
  }

  return {
    async createRecipe(input) {
      await delay()
      const id = `rec-${Date.now().toString(36)}`
      const recipe: Recipe = {
        ...structuredClone(SAMPLE_RECIPE),
        id,
        dishName: input.dishName,
        teacher: { name: input.teacherName, relation: input.teacherRelation, photoUrl: SAMPLE_RECIPE.teacher.photoUrl },
        status: 'UPLOADING',
        stage: 'TRANSCRIBING',
        createdAt: new Date().toISOString(),
      }
      db.recipes.unshift(recipe)
      save()
      return { recipeId: id, videoUploadUrl: `mock://upload/${id}/video`, teacherPhotoUploadUrl: `mock://upload/${id}/teacher` }
    },

    async uploadFile(url, blob, onProgress) {
      for (const pct of [25, 50, 75, 100]) {
        await delay()
        onProgress?.(pct)
      }
      // Small images persist as data URLs (survive reloads); videos only live for this page session.
      if (blob.type.startsWith('image/') && blob.size < 1_000_000) uploads.set(url, await blobToDataUrl(blob))
      else if (typeof URL.createObjectURL === 'function') uploads.set(url, URL.createObjectURL(blob))
    },

    async finishRecording(recipeId) {
      await delay()
      const r = find(recipeId)
      const video = uploads.get(`mock://upload/${recipeId}/video`)
      const photo = uploads.get(`mock://upload/${recipeId}/teacher`)
      if (video) r.videoUrl = video
      if (photo) r.teacher.photoUrl = photo
      r.status = 'PROCESSING'
      r.stage = 'TRANSCRIBING'
      r.error = undefined
      db.processingStartedAt[recipeId] = Date.now()
      save()
    },

    async listRecipes() {
      await delay()
      db.recipes.forEach(advance)
      return db.recipes.map(({ id, dishName, teacher, heroImageUrl, status, createdAt }) => ({
        id, dishName, teacher, heroImageUrl, status, createdAt,
      }))
    },

    async getRecipe(id, lang = 'en') {
      await delay()
      const r = find(id)
      advance(r)
      return { ...structuredClone(r), lang }
    },

    async observe() {
      await delay()
      return structuredClone(MOCK_OBSERVATIONS[observeCount++ % MOCK_OBSERVATIONS.length])
    },

    async speak() {
      return null
    },

    async compareStep(_recipeId, stepIndex) {
      await delay()
      return stepIndex % 2 === 0
        ? { verdict: 'not_yet', advice: 'Not yet — hers is a deeper orange. Cook 3–4 more minutes on low flame.' }
        : { verdict: 'looks_right', advice: 'Looks just like Nani’s! Move to the next step.' }
    },

    async answerQuestions(recipeId, answers) {
      await delay()
      const r = find(recipeId)
      const answered = new Set(answers.map((a) => a.id))
      r.openQuestions = r.openQuestions.filter((q) => !answered.has(q.id))
      r.version += 1
      save()
      return structuredClone(r)
    },
  }
}
