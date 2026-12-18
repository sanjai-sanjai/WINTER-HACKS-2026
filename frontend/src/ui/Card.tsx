import type { HTMLAttributes, ReactNode } from 'react'

export function Card({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={`rounded-3xl border border-line/80 bg-paper/80 p-5 ${className}`} {...rest}>
      {children}
    </div>
  )
}
