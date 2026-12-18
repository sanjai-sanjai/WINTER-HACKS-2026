import type { ApiClient } from './client'
import { createMockClient } from './mockClient'

// The HTTP client is wired in Task 12; until then everything runs on mock data.
export const api: ApiClient = createMockClient()

export type { ApiClient } from './client'
export * from './types'
