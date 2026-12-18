import { act, screen } from '@testing-library/react'
import { SAMPLE_RECIPE } from '../api/mockData'
import { useLang } from '../i18n/LanguageProvider'
import { RecipeBookPage } from '../recipe-book/RecipeBookPage'
import { renderAt } from '../test/renderWithApp'

const getRecipe = vi.fn()
vi.mock('../api', () => ({ api: { getRecipe: (...a: unknown[]) => getRecipe(...a), answerQuestions: vi.fn() } }))

let switchTo: (l: 'ta') => void = () => {}
function Grab() {
  switchTo = useLang().setLang
  return null
}

it('keeps the recipe on screen and shows a translating chip while a language loads', async () => {
  getRecipe.mockResolvedValueOnce({ ...SAMPLE_RECIPE, id: 'r1' }).mockReturnValueOnce(new Promise(() => {}))
  renderAt('/recipes/r1/book', '/recipes/:id/book', <><Grab /><RecipeBookPage /></>)
  await screen.findByRole('heading', { name: /gajar ka halwa/i })
  act(() => switchTo('ta'))
  expect(getRecipe).toHaveBeenLastCalledWith('r1', 'ta')
  const chip = await screen.findByRole('status')
  expect(chip).toHaveAccessibleName(/.+/)
  expect(chip.textContent).toContain('🌐')
  expect(screen.getByRole('heading', { name: /gajar ka halwa/i })).toBeInTheDocument()
})
