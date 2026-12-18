import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SAMPLE_RECIPE } from '../api/mockData'
import { renderAt } from '../test/renderWithApp'
import { PrepPage } from './PrepPage'

const getRecipe = vi.fn()
vi.mock('../api', () => ({ api: { getRecipe: (...a: unknown[]) => getRecipe(...a) } }))

it('lets you tick off ingredients before the cook-along', async () => {
  getRecipe.mockResolvedValue({ ...SAMPLE_RECIPE, id: 'r1' })
  renderAt('/recipes/r1/cook', '/recipes/:id/cook', <PrepPage />)
  expect(await screen.findByRole('heading', { level: 1, name: /before we start cooking/i })).toBeInTheDocument()
  expect(screen.getByText('0 of 6 ready')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('checkbox', { name: /desi ghee/i }))
  await userEvent.click(screen.getByRole('checkbox', { name: /sugar/i }))
  expect(screen.getByText('2 of 6 ready')).toBeInTheDocument()
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2')
  expect(screen.getByRole('link', { name: /start cook-along/i })).toHaveAttribute('href', '/recipes/r1/cook/live')
})
