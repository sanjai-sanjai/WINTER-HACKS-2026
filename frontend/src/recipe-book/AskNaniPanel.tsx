import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { api } from '../api'
import type { Recipe } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { Button } from '../ui/Button'
import { Icon } from '../ui/icons'

export function AskNaniPanel({ recipe, onUpdated }: { recipe: Recipe; onUpdated(r: Recipe): void }) {
  const t = useT()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<'ok' | 'fail' | null>(null)
  const [open, setOpen] = useState(false)

  const filled = Object.entries(answers).filter(([, a]) => a.trim())

  async function submit() {
    setSaving(true)
    try {
      const r = await api.answerQuestions(recipe.id, filled.map(([id, answer]) => ({ id, answer: answer.trim() })))
      setAnswers({})
      onUpdated(r)
      setToast('ok')
    } catch {
      setToast('fail')
    } finally {
      setSaving(false)
      window.setTimeout(() => setToast(null), 3500)
    }
  }

  const name = recipe.teacher.relation
  const first = recipe.openQuestions[0]
  return (
    <section aria-labelledby="ask-nani" className="rounded-2xl bg-[#eef0e2] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Icon name="question" className="h-11 w-11 shrink-0 text-ember" />
        <span aria-hidden className="h-12 w-px shrink-0 bg-ember/50" />
        <div className="min-w-0 flex-1 basis-40">
          <h2 id="ask-nani" className="font-display text-[1.5rem] font-bold leading-tight">
            {t('book.askTitle').replace('{name}', name)}
          </h2>
          <p className="text-[0.98rem]">{first ? first.questionEn : t('book.askNone')}</p>
        </div>
        {recipe.openQuestions.length > 0 && !open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="ml-auto flex shrink-0 items-center gap-1 rounded-full border-[1.5px] border-[#4f5a2e] px-3.5 py-2 text-[0.95rem] font-medium text-[#3e4724]"
          >
            {t('book.addAnswer').replace('{name}', name)}
            <Icon name="chevronRight" className="h-4 w-4" />
          </button>
        )}
      </div>
      {open && <p className="mt-3 text-[0.95rem] text-ink-soft">{t('book.askBody')}</p>}
      {!open || recipe.openQuestions.length === 0 ? null : (
        <ul className="mt-4 space-y-4">
          {recipe.openQuestions.map((q) => (
            <li key={q.id}>
              <label className="block">
                <span className="block text-lg font-semibold">{q.questionHi}</span>
                <span className="block text-ink-soft">{q.questionEn}</span>
                <input
                  aria-label={q.questionEn}
                  value={answers[q.id] ?? ''}
                  onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                  placeholder={t('book.answerPlaceholder')}
                  className="mt-2 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 py-3 text-lg outline-none focus:border-ember"
                />
              </label>
            </li>
          ))}
        </ul>
      )}
      {open && recipe.openQuestions.length > 0 && (
        <Button size="md" className="mt-4" onClick={submit} disabled={!filled.length || saving}>
          {saving ? t('book.updating') : t('book.update')}
        </Button>
      )}
      <AnimatePresence>
        {toast && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mt-3 rounded-full px-4 py-2 text-center font-medium ${toast === 'ok' ? 'bg-leaf text-white' : 'bg-ember text-white'}`}
          >
            {toast === 'ok' ? `✨ ${t('book.updated')}` : t('book.updateFailed')}
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  )
}
