export type { LangCode } from '../i18n/languages'
import type { LangCode } from '../i18n/languages'

export type RecipeStatus = 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED'
export type PipelineStage = 'TRANSCRIBING' | 'WATCHING' | 'WRITING' | 'PHOTOS' | 'DONE'
export const PIPELINE_STAGES: PipelineStage[] = ['TRANSCRIBING', 'WATCHING', 'WRITING', 'PHOTOS', 'DONE']

export interface Teacher {
  name: string
  relation: string
  photoUrl: string
}
export interface Ingredient {
  name: string
  quantity: string
  isEstimate: boolean
  originalWords?: string
}
export interface Step {
  index: number
  instruction: string
  startSec: number
  endSec: number
  frameUrl: string
  originalWords: string
  visualCue: string
}
export interface OpenQuestion {
  id: string
  stepIndex: number | null
  questionHi: string
  questionEn: string
  answer?: string
}
export interface RecipeSummary {
  id: string
  dishName: string
  teacher: Teacher
  heroImageUrl: string
  status: RecipeStatus
  createdAt: string
}
export interface Recipe extends RecipeSummary {
  description: string
  videoUrl: string
  stage: PipelineStage
  error?: string
  ingredients: Ingredient[]
  steps: Step[]
  openQuestions: OpenQuestion[]
  lang: LangCode
  version: number
}
export type NoteKind = 'ingredient' | 'technique' | 'answer' | 'tip'
export const NOTE_KINDS: NoteKind[] = ['ingredient', 'technique', 'answer', 'tip']
export interface LiveNote {
  id: string
  text: string
  kind: NoteKind
  atSec: number
}
export interface LiveQA {
  question: string
  askedAtSec: number
  answer?: string
}
export interface ObserveRequest {
  frameJpegBase64: string
  transcriptDelta: string
  notes: string[]
  recentQuestions: string[]
  secondsSinceLastQuestion: number
  elapsedSec: number
}
export interface ObserveResponse {
  notes: { text: string; kind: NoteKind }[]
  ingredients: string[]
  question: string | null
}
export interface CreateRecipeInput {
  dishName: string
  teacherName: string
  teacherRelation: string
  videoMime: string
}
export interface CreateRecipeResult {
  recipeId: string
  videoUploadUrl: string
  teacherPhotoUploadUrl: string
}
export interface CompareResult {
  verdict: 'looks_right' | 'not_yet' | 'gone_too_far'
  advice: string
}
