import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SAMPLE_RECIPE } from '../api/mockData'
import { renderAt } from '../test/renderWithApp'
import { RecipeBookPage } from './RecipeBookPage'

const getRecipe = vi.fn()
const answerQuestions = vi.fn()
vi.mock('../api', () => ({
  api: {
    getRecipe: (...a: unknown[]) => getRecipe(...a),
    answerQuestions: (...a: unknown[]) => answerQuestions(...a),
  },
}))

const recipe = { ...SAMPLE_RECIPE, id: 'r1', videoUrl: 'https://example.com/v.mp4' }
const open = () => renderAt('/recipes/r1/book', '/recipes/:id/book', <RecipeBookPage />)

describe('RecipeBookPage', () => {
  beforeEach(() => {
    getRecipe.mockReset().mockResolvedValue(recipe)
    answerQuestions.mockReset()
  })

  it('opens on Method and switches to Ingredients', async () => {
    open()
    expect(await screen.findByRole('tab', { name: /method/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Nani’s recipe · Kamla Devi')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /ingredients/i }))
    expect(screen.getByRole('tab', { name: /ingredients/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('article', { name: /step 1/i })).toBeNull()
  })

  it('renders estimate badge only for isEstimate ingredients', async () => {
    open()
    await userEvent.click(await screen.findByRole('tab', { name: /ingredients/i }))
    const list = await screen.findByRole('list', { name: /ingredients/i })
    const items = within(list).getAllByRole('listitem')
    recipe.ingredients.forEach((ing, i) => {
      expect(within(items[i]).queryByText(/estimate/i) !== null).toBe(ing.isEstimate)
    })
  })

  it('shows each step with its photo and her original words', async () => {
    open()
    const step3 = await screen.findByRole('article', { name: /step 3/i })
    expect(within(step3).getByRole('img')).toHaveAttribute('src', '/mock/step3.svg')
    expect(within(step3).getByText(/jab tak khushboo na aaye/)).toBeInTheDocument()
  })

  it('step clip modal seeks to startSec', async () => {
    open()
    const step4 = await screen.findByRole('article', { name: /step 4/i })
    await userEvent.click(within(step4).getByRole('button', { name: /watch this step/i }))
    const video = (await screen.findByTestId('step-clip')) as HTMLVideoElement
    video.dispatchEvent(new Event('loadedmetadata'))
    expect(video.currentTime).toBe(170)
  })

  it('submitting answers calls api.answerQuestions with ids and shows updated version', async () => {
    answerQuestions.mockResolvedValue({ ...recipe, version: 2, openQuestions: recipe.openQuestions.slice(1) })
    open()
    await userEvent.click(await screen.findByRole('button', { name: /add nani’s answer/i }))
    const box = await screen.findByLabelText(recipe.openQuestions[0].questionEn)
    await userEvent.type(box, 'bees minute')
    await userEvent.click(screen.getByRole('button', { name: /update recipe/i }))
    expect(answerQuestions).toHaveBeenCalledWith('r1', [{ id: 'q1', answer: 'bees minute' }])
    expect(await screen.findByText(/recipe updated/i)).toBeInTheDocument()
  })
})
