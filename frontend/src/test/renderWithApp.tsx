import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LanguageProvider } from '../i18n/LanguageProvider'

/** Render a page at a route, inside the language provider. */
export function renderAt(path: string, pattern: string, element: ReactNode) {
  return render(
    <LanguageProvider initialLang="en">
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={pattern} element={element} />
          <Route path="*" element={<div data-testid="elsewhere" />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  )
}
