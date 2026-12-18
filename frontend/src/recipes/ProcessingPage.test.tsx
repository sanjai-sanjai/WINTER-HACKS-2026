import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SAMPLE_RECIPE } from '../api/mockData'
import { renderAt } from '../test/renderWithApp'
import { ProcessingPage } from './ProcessingPage'

const getRecipe = vi.fn()
const finishRecording = vi.fn()
vi.mock('../api', () => ({ api: { getRecipe: (...a: unknown[]) => getRecipe(...a), finishRecording: (...a: unknown[]) => finishRecording(...a) } }))

describe('ProcessingPage', () => {
  beforeEach(() => {
    getRecipe.mockReset()
    finishRecording.mockReset().mockResolvedValue(undefined)
  })

  it('shows FAILED error and retry button', async () => {
    getRecipe.mockResolvedValue({ ...SAMPLE_RECIPE, status: 'FAILED', error: 'Video too long' })
    renderAt('/recipes/r1/processing', '/recipes/:id/processing', <ProcessingPage />)
    expect(await screen.findByText('Video too long')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(finishRecording).toHaveBeenCalledWith('r1', expect.anything())
  })

  it('shows celebration on READY', async () => {
    getRecipe.mockResolvedValue({ ...SAMPLE_RECIPE, status: 'READY', stage: 'DONE' })
    renderAt('/recipes/r1/processing', '/recipes/:id/processing', <ProcessingPage />)
    expect(await screen.findByText(/recipe knowledge updated/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /view recipe/i })).toHaveAttribute('href', '/recipes/r1')
  })

  it('marks finished stages while processing', async () => {
    getRecipe.mockResolvedValue({ ...SAMPLE_RECIPE, status: 'PROCESSING', stage: 'WRITING' })
    renderAt('/recipes/r1/processing', '/recipes/:id/processing', <ProcessingPage />)
    const items = await screen.findAllByRole('listitem')
    expect(items[0]).toHaveAttribute('data-state', 'done')
    expect(items[2]).toHaveAttribute('data-state', 'active')
    expect(items[3]).toHaveAttribute('data-state', 'waiting')
    expect(screen.getByText('3 of 5 stages')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
    expect(screen.getByRole('link', { name: /go to my recipes/i })).toHaveAttribute('href', '/recipes')
  })
})
