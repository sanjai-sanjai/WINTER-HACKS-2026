import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { HomePage } from './HomePage'

it('leads with Annapurna and the two ways in', () => {
  render(
    <MemoryRouter>
      <LanguageProvider>
        <HomePage />
      </LanguageProvider>
    </MemoryRouter>,
  )
  expect(screen.getByRole('heading', { level: 1, name: /keep the taste of home/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /record a family recipe/i })).toHaveAttribute('href', '/record')
  expect(screen.getByRole('link', { name: /explore my recipes/i })).toHaveAttribute('href', '/recipes')
  expect(screen.getByRole('button', { name: /hi, i’m annapurna/i })).toBeInTheDocument()
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Record', 'Preserve', 'Cook again'])
})
