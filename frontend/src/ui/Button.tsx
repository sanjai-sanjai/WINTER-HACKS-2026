import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-saffron to-chilli text-white shadow-lg shadow-saffron/30 hover:brightness-110',
  secondary: 'bg-white text-chilli ring-2 ring-saffron/40 hover:bg-saffron/10',
  ghost: 'text-ink/80 hover:bg-ink/5',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'lg'; children: ReactNode }) {
  const sizing = size === 'lg' ? 'px-7 py-4 text-lg' : 'px-5 py-2.5'
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-95 disabled:opacity-50 ${sizing} ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
