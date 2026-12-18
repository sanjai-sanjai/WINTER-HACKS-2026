import type { HTMLAttributes, ReactNode } from 'react'

export function Card({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={`rounded-3xl bg-white/90 p-5 shadow-[0_8px_30px_-12px_rgba(184,58,46,0.25)] ring-1 ring-saffron/10 ${className}`} {...rest}>
      {children}
    </div>
  )
}
