import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SAMPLE_RECIPE } from '../api/mockData'
import { renderAt } from '../test/renderWithApp'
import { CookPage } from './CookPage'

const getRecipe = vi.fn()
const compareStep = vi.fn()
const speakText = vi.fn()
vi.mock('../api', () => ({
  api: {
    getRecipe: (...a: unknown[]) => getRecipe(...a),
    compareStep: (...a: unknown[]) => compareStep(...a),
  },
}))
vi.mock('../live/speak', () => ({ speakText: (...a: unknown[]) => speakText(...a) }))
vi.mock('../vision/DetectionOverlay', () => ({ DetectionOverlay: () => null }))
vi.mock('../record/useCamera', () => ({
  useCamera: () => ({ videoRef: { current: null }, bindVideo: () => {}, stream: {}, error: null, start: vi.fn(), stop: vi.fn(), captureJpeg: () => 'jpeg' }),
}))

const recipe = { ...SAMPLE_RECIPE, id: 'r1' }
const open = () => renderAt('/recipes/r1/cook/live', '/recipes/:id/cook/live', <CookPage />)

describe('CookPage', () => {
  beforeEach(() => {
    getRecipe.mockReset().mockResolvedValue(recipe)
    compareStep.mockReset()
    speakText.mockReset().mockResolvedValue(undefined)
  })

  it('Next advances and speaks step instruction', async () => {
    open()
    expect(await screen.findByText(/step 1 of 6/i)).toBeInTheDocument()
    await waitFor(() => expect(speakText).toHaveBeenLastCalledWith(recipe.steps[0].instruction, expect.anything()))
    await userEvent.click(screen.getByRole('button', { name: /next/i }))
    expect(await screen.findByText(/step 2 of 6/i)).toBeInTheDocument()
    await waitFor(() => expect(speakText).toHaveBeenLastCalledWith(recipe.steps[1].instruction, expect.anything()))
  })

  it('compare shows not_yet verdict and advice', async () => {
    compareStep.mockResolvedValue({ verdict: 'not_yet', advice: 'Hers is darker brown. Cook 3–4 more minutes.' })
    open()
    await screen.findByText(/step 1 of 6/i)
    await userEvent.click(screen.getByRole('button', { name: /does mine look right/i }))
    expect(compareStep).toHaveBeenCalledWith('r1', 1, 'jpeg')
    expect(await screen.findByText(/not quite yet/i)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /your pan/i })).toHaveAttribute('src', 'data:image/jpeg;base64,jpeg')
    expect(screen.getByText(/darker brown/)).toBeInTheDocument()
    expect(speakText).toHaveBeenLastCalledWith('Hers is darker brown. Cook 3–4 more minutes.', expect.anything())
  })

  it('finishing shows the cooking memory page with her name and your dish photo', async () => {
    open()
    await screen.findByText(/step 1 of 6/i)
    for (let n = 1; n <= 6; n++) {
      await screen.findByText(new RegExp(`step ${n} of 6`, 'i'))
      await userEvent.click(screen.getByRole('button', { name: n === 6 ? /finish/i : /next/i }))
    }
    expect(await screen.findByRole('heading', { name: /you made a little piece of home/i })).toBeInTheDocument()
    expect(screen.getByText('6 of 6 steps completed')).toBeInTheDocument()
    expect(screen.getByText(/Inspired by Nani · Kamla Devi/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /your gajar ka halwa/i })).toHaveAttribute('src', 'data:image/jpeg;base64,jpeg')
    await userEvent.click(screen.getByRole('button', { name: /save my cooking memory/i }))
    expect(JSON.parse(localStorage.getItem('andaaz.memories') ?? '[]')[0]).toMatchObject({ recipeId: 'r1' })
  })
})
