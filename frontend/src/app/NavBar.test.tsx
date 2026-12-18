import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { NavBar } from './NavBar'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider>
        <NavBar />
      </LanguageProvider>
    </MemoryRouter>,
  )
}

describe('NavBar', () => {
  it('shows Home, Record, Recipes tabs and a language select with 11 options', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Record' })).toHaveAttribute('href', '/record')
    expect(screen.getByRole('link', { name: 'Recipes' })).toHaveAttribute('href', '/recipes')
    const select = screen.getByRole('combobox', { name: /language/i })
    expect(select.querySelectorAll('option')).toHaveLength(11)
  })

  it('marks the current tab and offers a back button away from home', () => {
    renderAt('/recipes/abc')
    expect(screen.getByRole('link', { name: 'Recipes' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument()
  })

  it('has no back button on the home page', () => {
    renderAt('/')
    expect(screen.queryByRole('button', { name: /back/i })).toBeNull()
  })
})
