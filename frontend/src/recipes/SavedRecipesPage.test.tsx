import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SAMPLE_RECIPE } from '../api/mockData'
import { renderAt } from '../test/renderWithApp'
import { SavedRecipesPage } from './SavedRecipesPage'

const listRecipes = vi.fn()
vi.mock('../api', () => ({ api: { listRecipes: () => listRecipes() } }))

const LADDOO = {
  ...SAMPLE_RECIPE,
  id: 'til',
  dishName: 'Til ke Laddoo',
  teacher: { name: 'Meenakshi', relation: 'Paati', photoUrl: '' },
}

describe('SavedRecipesPage', () => {
  it('renders cards with dish name and teacher', async () => {
    listRecipes.mockResolvedValue([SAMPLE_RECIPE])
    renderAt('/recipes', '/recipes', <SavedRecipesPage />)
    expect(await screen.findByText('Gajar ka Halwa')).toBeInTheDocument()
    expect(screen.getByText('Nani · Kamla Devi')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /gajar ka halwa/i })).toHaveAttribute('href', '/recipes/sample-gajar-halwa')
    expect(screen.getByRole('link', { name: /record another recipe/i })).toHaveAttribute('href', '/record')
  })

  it('links a processing recipe to its progress page', async () => {
    listRecipes.mockResolvedValue([{ ...SAMPLE_RECIPE, id: 'p1', status: 'PROCESSING' }])
    renderAt('/recipes', '/recipes', <SavedRecipesPage />)
    expect(await screen.findByRole('link', { name: /gajar ka halwa/i })).toHaveAttribute('href', '/recipes/p1/processing')
  })

  it('filters by search text and by cook', async () => {
    listRecipes.mockResolvedValue([SAMPLE_RECIPE, LADDOO])
    renderAt('/recipes', '/recipes', <SavedRecipesPage />)
    await screen.findByText('Til ke Laddoo')
    await userEvent.type(screen.getByRole('searchbox'), 'kamla')
    expect(screen.queryByText('Til ke Laddoo')).toBeNull()
    expect(screen.getByText('Gajar ka Halwa')).toBeInTheDocument()
    await userEvent.clear(screen.getByRole('searchbox'))
    await userEvent.click(screen.getByRole('button', { name: 'Paati' }))
    expect(screen.queryByText('Gajar ka Halwa')).toBeNull()
    expect(screen.getByText('Til ke Laddoo')).toBeInTheDocument()
  })

  it('shows empty state with Record CTA', async () => {
    listRecipes.mockResolvedValue([])
    renderAt('/recipes', '/recipes', <SavedRecipesPage />)
    expect(await screen.findByRole('link', { name: /record a family recipe/i })).toHaveAttribute('href', '/record')
  })
})
