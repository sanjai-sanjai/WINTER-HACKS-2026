import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import type { LiveNote, NoteKind } from '../api/types'
import { useT } from '../i18n/LanguageProvider'

const ICON: Record<NoteKind, string> = { ingredient: '🧂', technique: '🥄', answer: '💬', tip: '💡' }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function NotesPanel({ notes }: { notes: LiveNote[] }) {
  const t = useT()
  const listRef = useRef<HTMLOListElement | null>(null)
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [notes.length])

  return (
    <section
      aria-label={t('live.notes')}
      className="flex max-h-full flex-col overflow-hidden rounded-3xl bg-night/55 text-cream shadow-2xl ring-1 ring-white/10 backdrop-blur-md"
    >
      <h2 className="flex items-center justify-between px-4 pb-1 pt-3 font-display text-lg text-marigold">
        {t('live.notes')}
        <span className="rounded-full bg-white/10 px-2 font-sans text-xs text-cream/80">{notes.length}</span>
      </h2>
      {notes.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-cream/70">{t('live.notesEmpty')}</p>
      ) : (
        <ol ref={listRef} className="space-y-1.5 overflow-y-auto px-3 pb-3" aria-live="polite">
          <AnimatePresence initial={false}>
            {notes.map((n) => (
              <motion.li
                key={n.id}
                layout
                initial={{ opacity: 0, x: -24, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className={`flex gap-2 rounded-2xl px-3 py-2 text-sm leading-snug ${
                  n.kind === 'answer' ? 'bg-cardamom/50' : 'bg-white/10'
                }`}
              >
                <span aria-hidden>{ICON[n.kind]}</span>
                <span className="flex-1">{n.text}</span>
                <span className="shrink-0 text-[11px] text-cream/50">{fmt(n.atSec)}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </section>
  )
}
