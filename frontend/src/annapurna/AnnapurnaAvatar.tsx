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

// Halo colour tells the mood at a glance, even at small sizes.
const HALO: Record<AnnapurnaMood, string> = {
  idle: '#F2A007',
  listening: '#5E7D3A',
  noticing: '#F2B705',
  asking: '#E8892B',
  thinking: '#8B7FD6',
  happy: '#F2A007',
}

const SIZES = { sm: 72, md: 120, lg: 240 }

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
  const animate = !reduce

  return (
    <div
      role="img"
      aria-label={LABELS[mood]}
      className={`relative shrink-0 ${className}`}
      style={{ width: px, height: px }}
    >
      {/* Mood halo */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ background: `radial-gradient(circle, ${HALO[mood]}66 0%, ${HALO[mood]}00 70%)` }}
        animate={
          animate
            ? { scale: mood === 'listening' ? [1, 1.15, 1] : [1, 1.05, 1], opacity: [0.7, 1, 0.7] }
            : undefined
        }
        transition={{ duration: mood === 'listening' ? 1.2 : 3, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.svg
        viewBox="0 0 200 200"
        className="relative h-full w-full"
        aria-hidden
        animate={
          animate
            ? mood === 'asking'
              ? { y: [0, -6, 0] }
              : mood === 'happy'
                ? { rotate: [0, -3, 3, 0] }
                : { y: [0, -2, 0] }
            : undefined
        }
        transition={{ duration: mood === 'asking' ? 0.8 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Saree body with pallu over the shoulder */}
        <path d="M44 196 C46 150 70 128 100 128 C130 128 154 150 156 196 Z" fill="#E8892B" />
        <path d="M100 128 C126 130 150 152 156 196 L128 196 C124 168 112 146 100 128 Z" fill="#B83A2E" />
        <path d="M60 172 Q100 186 140 172" stroke="#F2B705" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* Neck */}
        <rect x="90" y="110" width="20" height="22" rx="8" fill="#B9774E" />
        {/* Hair back + bun */}
        <circle cx="100" cy="74" r="44" fill="#2B1D14" />
        <circle cx="100" cy="30" r="17" fill="#2B1D14" />
        <path d="M84 26 Q100 16 116 26" stroke="#F2B705" strokeWidth="4" fill="none" strokeLinecap="round" />
        {/* Face */}
        <ellipse cx="100" cy="82" rx="34" ry="38" fill="#C98A5E" />
        {/* Hair parting */}
        <path d="M66 70 Q72 40 100 40 Q128 40 134 70 Q120 52 100 52 Q80 52 66 70 Z" fill="#2B1D14" />
        <path d="M100 40 L100 52" stroke="#B83A2E" strokeWidth="3" />
        {/* Bindi */}
        <circle cx="100" cy="64" r="3.6" fill="#B83A2E" />
        {/* Eyes: blink loop */}
        <motion.g
          style={{ originY: '82px' }}
          animate={animate ? { scaleY: [1, 1, 0.1, 1] } : undefined}
          transition={{ duration: 4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        >
          {mood === 'happy' ? (
            <>
              <path d="M80 82 Q86 76 92 82" stroke="#2B1D14" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <path d="M108 82 Q114 76 120 82" stroke="#2B1D14" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="86" cy="82" rx="4.5" ry={mood === 'noticing' ? 6 : 5} fill="#2B1D14" />
              <ellipse cx="114" cy="82" rx="4.5" ry={mood === 'noticing' ? 6 : 5} fill="#2B1D14" />
              <circle cx="87.5" cy="80" r="1.4" fill="#fff" />
              <circle cx="115.5" cy="80" r="1.4" fill="#fff" />
            </>
          )}
        </motion.g>
        {/* Cheeks */}
        <circle cx="76" cy="96" r="6" fill="#E8892B" opacity=".35" />
        <circle cx="124" cy="96" r="6" fill="#E8892B" opacity=".35" />
        {/* Mouth */}
        {mood === 'asking' ? (
          <ellipse cx="100" cy="102" rx="5" ry="6" fill="#7A2A1F" />
        ) : mood === 'thinking' ? (
          <path d="M92 103 L108 101" stroke="#7A2A1F" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <path d="M88 100 Q100 110 112 100" stroke="#7A2A1F" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        )}
        {/* Jhumka earrings */}
        <circle cx="66" cy="96" r="4" fill="#F2B705" />
        <circle cx="134" cy="96" r="4" fill="#F2B705" />
        {/* Ladle (karchhi) held up */}
        <g transform="rotate(-18 160 140)">
          <rect x="157" y="96" width="6" height="60" rx="3" fill="#8A5A3B" />
          <ellipse cx="160" cy="94" rx="12" ry="8" fill="#9AA0A6" />
        </g>
        <circle cx="152" cy="150" r="9" fill="#C98A5E" />
      </motion.svg>

      {/* Mood badges */}
      {mood === 'asking' && (
        <motion.span
          data-testid="badge-asking"
          className="absolute -right-1 -top-1 grid h-[34%] w-[34%] place-items-center rounded-full bg-saffron font-display text-white shadow-lg"
          style={{ fontSize: px * 0.2 }}
          initial={animate ? { scale: 0 } : false}
          animate={{ scale: 1 }}
        >
          ?
        </motion.span>
      )}
      {mood === 'noticing' && (
        <motion.span
          className="absolute -right-1 -top-1"
          style={{ fontSize: px * 0.25 }}
          initial={animate ? { scale: 0, rotate: -30 } : false}
          animate={{ scale: 1, rotate: 0 }}
        >
          ✨
        </motion.span>
      )}
      {mood === 'thinking' && (
        <motion.span
          className="absolute -right-1 -top-1"
          style={{ fontSize: px * 0.22 }}
          animate={animate ? { y: [0, -4, 0], opacity: [0.6, 1, 0.6] } : undefined}
          transition={{ duration: 1.6, repeat: Infinity }}
        >
          💭
        </motion.span>
      )}
    </div>
  )
}
