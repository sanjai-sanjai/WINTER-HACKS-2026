import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import type { LiveNote } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { colorFor } from '../vision/colors'

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const glass = 'rounded-2xl bg-[#3a2418]/55 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md'

export function NotesPanel({ notes }: { notes: LiveNote[] }) {
  const t = useT()
  const listRef = useRef<HTMLOListElement | null>(null)
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [notes.length])

  return (
    <section aria-label={t('live.notes')} className={`flex max-h-full flex-col overflow-hidden ${glass}`}>
      <h2 className="border-b border-white/15 px-3.5 pb-2 pt-3 text-lg font-semibold">{t('live.notes')}</h2>
      {notes.length === 0 ? (
        <p className="px-3.5 py-3 text-sm text-white/75">{t('live.notesEmpty')}</p>
      ) : (
        <ol ref={listRef} className="space-y-0.5 overflow-y-auto px-1.5 py-1.5" aria-live="polite">
          <AnimatePresence initial={false}>
            {notes.map((n, i) => (
              <motion.li
                key={n.id}
                layout
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className={`grid grid-cols-[auto_auto_1fr] items-baseline gap-x-2 rounded-xl px-2 py-1.5 text-sm leading-snug ${
                  i === notes.length - 1 ? 'bg-[#7a4a2c]/70' : ''
                } ${n.kind === 'answer' ? 'text-[#d8f0b0]' : ''}`}
              >
                <span aria-hidden className="h-2 w-2 translate-y-[-1px] rounded-full bg-ember-hi" />
                <span className="tabular-nums text-white/90">{fmt(n.atSec)}</span>
                <span>{n.text}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </section>
  )
}

export function IngredientsPanel({ items }: { items: string[] }) {
  const t = useT()
  if (!items.length) return null
  return (
    <section aria-label={t('live.ingredients')} className={`w-40 overflow-hidden sm:w-48 ${glass}`}>
      <h2 className="px-3.5 pt-3 text-lg font-semibold leading-tight">{t('live.ingredients')}</h2>
      <p className="border-b border-white/15 px-3.5 pb-2 text-sm text-white/75">{t('live.found').replace('{n}', String(items.length))}</p>
      <ul className="max-h-56 space-y-0.5 overflow-y-auto p-1.5" aria-live="polite">
        <AnimatePresence initial={false}>
          {items.map((l, i) => (
            <motion.li
              key={l}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[0.95rem] capitalize ${i === items.length - 1 ? 'bg-[#7a4a2c]/70' : ''}`}
            >
              <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: colorFor(l) }} />
              {l}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}
