import { render, screen } from '@testing-library/react'
import { AnnapurnaAvatar } from './AnnapurnaAvatar'

describe('AnnapurnaAvatar', () => {
  it('exposes mood for assistive tech', () => {
    render(<AnnapurnaAvatar mood="listening" />)
    expect(screen.getByRole('img', { name: 'Annapurna is listening' })).toBeInTheDocument()
  })

  it('shows a question mark badge when asking', () => {
    render(<AnnapurnaAvatar mood="asking" />)
    expect(screen.getByRole('img', { name: 'Annapurna is asking a question' })).toBeInTheDocument()
    expect(screen.getByTestId('badge-asking')).toBeInTheDocument()
  })
})
