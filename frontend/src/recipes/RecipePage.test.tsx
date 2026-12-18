import { screen } from '@testing-library/react'
import { SAMPLE_RECIPE } from '../api/mockData'
import { renderAt } from '../test/renderWithApp'
import { RecipePage } from './RecipePage'

const getRecipe = vi.fn()
vi.mock('../api', () => ({ api: { getRecipe: (...a: unknown[]) => getRecipe(...a) } }))

describe('RecipePage', () => {
  it('shows who told the recipe and both actions', async () => {
    getRecipe.mockResolvedValue(SAMPLE_RECIPE)
    renderAt('/recipes/sample-gajar-halwa', '/recipes/:id', <RecipePage />)
    expect(await screen.findByRole('heading', { name: 'Gajar ka Halwa' })).toBeInTheDocument()
    expect(screen.getByText('Kamla Devi')).toBeInTheDocument()
    expect(screen.getByText('Nani · Family cook')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /the story behind this recipe/i })).toBeInTheDocument()
    expect(screen.getByText(/Gajar ko achhe se ghis lo/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /read recipe book/i })).toHaveAttribute('href', '/recipes/sample-gajar-halwa/book')
    expect(screen.getByRole('link', { name: /start cooking/i })).toHaveAttribute('href', '/recipes/sample-gajar-halwa/cook')
  })

  it('asks for the recipe in the selected language', async () => {
    localStorage.setItem('andaaz.lang', 'ta')
    getRecipe.mockResolvedValue({ ...SAMPLE_RECIPE, lang: 'ta' })
    renderAt('/recipes/x', '/recipes/:id', <RecipePage />)
    await screen.findByRole('heading', { name: 'Gajar ka Halwa' })
    expect(getRecipe).toHaveBeenLastCalledWith('x', 'en')
  })
})
