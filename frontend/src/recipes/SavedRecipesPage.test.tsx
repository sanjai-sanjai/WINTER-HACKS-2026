import { screen } from '@testing-library/react'
import { SAMPLE_RECIPE } from '../api/mockData'
import { renderAt } from '../test/renderWithApp'
import { SavedRecipesPage } from './SavedRecipesPage'

const listRecipes = vi.fn()
vi.mock('../api', () => ({ api: { listRecipes: () => listRecipes() } }))

describe('SavedRecipesPage', () => {
  it('renders cards with dish name and teacher', async () => {
    listRecipes.mockResolvedValue([SAMPLE_RECIPE])
    renderAt('/recipes', '/recipes', <SavedRecipesPage />)
    expect(await screen.findByText('Gajar ka Halwa')).toBeInTheDocument()
    expect(screen.getByText(/Nani/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /gajar ka halwa/i })).toHaveAttribute('href', '/recipes/sample-gajar-halwa')
  })

  it('links a processing recipe to its progress page', async () => {
    listRecipes.mockResolvedValue([{ ...SAMPLE_RECIPE, id: 'p1', status: 'PROCESSING' }])
    renderAt('/recipes', '/recipes', <SavedRecipesPage />)
    expect(await screen.findByRole('link', { name: /gajar ka halwa/i })).toHaveAttribute('href', '/recipes/p1/processing')
  })

  it('shows empty state with Record CTA', async () => {
    listRecipes.mockResolvedValue([])
    renderAt('/recipes', '/recipes', <SavedRecipesPage />)
    expect(await screen.findByRole('link', { name: /record a family recipe/i })).toHaveAttribute('href', '/record')
  })
})
