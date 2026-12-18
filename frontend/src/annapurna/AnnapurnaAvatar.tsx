import { motion, useReducedMotion } from 'framer-motion'

export type AnnapurnaMood = 'idle' | 'listening' | 'noticing' | 'asking' | 'thinking' | 'happy'

const LABELS: Record<AnnapurnaMood, string> = {
  idle: 'Annapurna is here',
  listening: 'Annapurna is listening',
  noticing: 'Annapurna noticed something',
  asking: 'Annapurna is asking a question',
  thinking: 'Annapurna is thinking',
  happy: 'Annapurna is happy',
}

// The ring colour tells the mood at a glance, even at small sizes.
const RING: Record<AnnapurnaMood, string> = {
  idle: '#FFF8F3',
  listening: '#7FA33A',
  noticing: '#F2B705',
  asking: '#DA6020',
  thinking: '#C9A27E',
  happy: '#F2A007',
}

const SIZES = { xs: 44, sm: 64, md: 112, lg: 200 }
export const ANNAPURNA_FACE = '/art/annapurna-face.webp'

/** Annapurna's portrait (from the reference art) with a mood ring and badges. */
export function AnnapurnaAvatar({
  mood = 'idle',
  size = 'md',
  className = '',
}: {
  mood?: AnnapurnaMood
  size?: keyof typeof SIZES
  className?: string
}) {
  const reduce = useReducedMotion()
  const px = SIZES[size]
  const ring = Math.max(3, Math.round(px / 22))
  const pulsing = !reduce && (mood === 'listening' || mood === 'thinking')
  return (
    <div role="img" aria-label={LABELS[mood]} className={`relative shrink-0 ${className}`} style={{ width: px, height: px }}>
      {pulsing && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{ boxShadow: `0 0 0 ${ring}px ${RING[mood]}` }}
          animate={{ scale: [1, 1.14, 1], opacity: [0.7, 0, 0.7] }}
          transition={{ duration: mood === 'thinking' ? 1.4 : 2, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <motion.img
        src={ANNAPURNA_FACE}
        alt=""
        draggable={false}
        className="h-full w-full rounded-full object-cover shadow-[0_8px_22px_-10px_rgba(90,40,10,0.55)]"
        style={{ boxShadow: `0 0 0 ${ring}px ${RING[mood]}, 0 8px 22px -10px rgba(90,40,10,0.55)` }}
        animate={reduce ? undefined : mood === 'happy' ? { rotate: [0, -3, 3, 0] } : mood === 'noticing' ? { scale: [1, 1.05, 1] } : { rotate: 0, scale: 1 }}
        transition={{ duration: 0.7 }}
      />
      {mood === 'asking' && (
        <motion.span
          data-testid="badge-asking"
          aria-hidden
          initial={reduce ? false : { scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -right-1 -top-1 grid place-items-center rounded-full bg-ember font-display font-bold text-white ring-2 ring-paper"
          style={{ width: px * 0.36, height: px * 0.36, fontSize: px * 0.22 }}
        >
          ?
        </motion.span>
      )}
      {mood === 'noticing' && (
        <span aria-hidden className="absolute -right-1 -top-1 rounded-full bg-turmeric px-1.5 text-xs font-bold text-ink ring-2 ring-paper">
          !
        </span>
      )}
    </div>
  )
}
