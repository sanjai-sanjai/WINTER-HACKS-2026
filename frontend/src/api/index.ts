import type { ApiClient } from './client'
import { createHttpClient } from './httpClient'
import { createMockClient } from './mockClient'

const apiUrl = import.meta.env.VITE_API_URL as string | undefined

/** Real backend when VITE_API_MODE=http and VITE_API_URL is set; otherwise the offline mock (sample recipe, canned Annapurna). */
export const apiMode: 'http' | 'mock' = import.meta.env.VITE_API_MODE === 'http' && apiUrl ? 'http' : 'mock'
export const api: ApiClient = apiMode === 'http' ? createHttpClient(apiUrl!) : createMockClient()

export type { ApiClient } from './client'
export * from './types'
