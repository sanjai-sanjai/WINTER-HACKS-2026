import type {
  CompareResult,
  CreateRecipeInput,
  CreateRecipeResult,
  LangCode,
  LiveNote,
  LiveQA,
  ObserveRequest,
  ObserveResponse,
  Recipe,
  RecipeSummary,
} from './types'

export interface ApiClient {
  createRecipe(input: CreateRecipeInput): Promise<CreateRecipeResult>
  uploadFile(url: string, blob: Blob, onProgress?: (pct: number) => void): Promise<void>
  finishRecording(recipeId: string, body: { liveNotes: LiveNote[]; liveQA: LiveQA[]; durationSec: number }): Promise<void>
  listRecipes(): Promise<RecipeSummary[]>
  getRecipe(id: string, lang?: LangCode): Promise<Recipe>
  observe(req: ObserveRequest): Promise<ObserveResponse>
  /** null => caller falls back to window.speechSynthesis */
  speak(text: string): Promise<Blob | null>
  compareStep(recipeId: string, stepIndex: number, photoJpegBase64: string): Promise<CompareResult>
  answerQuestions(recipeId: string, answers: { id: string; answer: string }[]): Promise<Recipe>
}
