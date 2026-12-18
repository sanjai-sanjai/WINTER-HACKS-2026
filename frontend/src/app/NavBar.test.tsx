import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { NavBar } from './NavBar'

describe('NavBar', () => {
  it('shows Home, Record, Saved Recipes and a language select with 11 options', () => {
    render(
      <MemoryRouter>
        <LanguageProvider>
          <NavBar />
        </LanguageProvider>
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('link', { name: /home/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /record/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /saved recipes/i }).length).toBeGreaterThan(0)
    const select = screen.getByRole('combobox', { name: /language/i })
    expect(select.querySelectorAll('option')).toHaveLength(11)
  })
})
