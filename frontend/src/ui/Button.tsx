import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { Icon, type IconName } from './icons'

export type Variant = 'primary' | 'outline' | 'soft' | 'ghost'

const BASE =
  'group inline-flex items-center gap-3 rounded-2xl font-semibold transition active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-gradient-to-b from-ember-hi to-ember text-white shadow-[0_10px_24px_-12px_rgba(190,72,7,0.75),inset_0_1px_0_rgba(255,255,255,0.25)] hover:brightness-105',
  outline: 'border-[1.5px] border-ember/70 bg-paper/70 text-ink hover:bg-paper',
  soft: 'border-[1.5px] border-line bg-paper text-ink hover:border-ember/60',
  ghost: 'text-ink-soft hover:bg-ink/5',
}

const SIZES = { md: 'px-5 py-3 text-base', lg: 'px-5 py-4 text-lg sm:text-xl' }

export function buttonClass(variant: Variant = 'primary', size: 'md' | 'lg' = 'lg', extra = '') {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${extra}`
}

/** Icon in a tinted tile, as on the recipe actions in the reference. */
function Lead({ icon, variant }: { icon?: IconName; variant: Variant }) {
  if (!icon) return null
  return (
    <span
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
        variant === 'primary' ? 'bg-white/15' : 'bg-ember-wash text-ember'
      }`}
    >
      <Icon name={icon} className="h-6 w-6" />
    </span>
  )
}

function Trail({ trail }: { trail?: IconName | false }) {
  if (!trail) return null
  return <Icon name={trail} className="ml-auto h-6 w-6 shrink-0 transition group-hover:translate-x-0.5" />
}

type Common = { variant?: Variant; size?: 'md' | 'lg'; icon?: IconName; trail?: IconName | false; children: ReactNode }

export function Button({
  variant = 'primary',
  size = 'lg',
  icon,
  trail,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & Common) {
  return (
    <button className={buttonClass(variant, size, className)} {...rest}>
      <Lead icon={icon} variant={variant} />
      <span className={trail ? 'min-w-0 flex-1 text-left' : ''}>{children}</span>
      <Trail trail={trail} />
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  size = 'lg',
  icon,
  trail,
  className = '',
  children,
  ...rest
}: LinkProps & Common) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      <Lead icon={icon} variant={variant} />
      <span className={trail ? 'min-w-0 flex-1 text-left' : ''}>{children}</span>
      <Trail trail={trail} />
    </Link>
  )
}
