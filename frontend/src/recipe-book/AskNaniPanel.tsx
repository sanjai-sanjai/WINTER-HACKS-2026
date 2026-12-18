import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { api } from '../api'
import type { Recipe } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { Button } from '../ui/Button'

export function AskNaniPanel({ recipe, onUpdated }: { recipe: Recipe; onUpdated(r: Recipe): void }) {
  const t = useT()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<'ok' | 'fail' | null>(null)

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

  return (
    <section aria-labelledby="ask-nani" className="rounded-3xl border-2 border-dashed border-cardamom/50 bg-cardamom/5 p-5">
      <h2 id="ask-nani" className="font-hand text-2xl font-bold text-cardamom">
        💬 {t('book.askTitle').replace('{name}', recipe.teacher.relation)}
      </h2>
      <p className="mt-1 text-sm text-ink/70">{t('book.askBody')}</p>
      {recipe.openQuestions.length === 0 ? (
        <p className="mt-3 font-hand text-lg text-cardamom">{t('book.askNone')}</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {recipe.openQuestions.map((q) => (
            <li key={q.id}>
              <label className="block">
                <span className="block font-semibold">{q.questionHi}</span>
                <span className="block text-sm text-ink/60">{q.questionEn}</span>
                <input
                  aria-label={q.questionEn}
                  value={answers[q.id] ?? ''}
                  onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                  placeholder={t('book.answerPlaceholder')}
                  className="mt-2 w-full rounded-2xl border-2 border-cardamom/25 bg-white px-4 py-2.5 outline-none focus:border-cardamom"
                />
              </label>
            </li>
          ))}
        </ul>
      )}
      {recipe.openQuestions.length > 0 && (
        <Button className="mt-4" onClick={submit} disabled={!filled.length || saving}>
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
            className={`mt-3 rounded-full px-4 py-2 text-center font-medium ${toast === 'ok' ? 'bg-cardamom text-white' : 'bg-chilli text-white'}`}
          >
            {toast === 'ok' ? `✨ ${t('book.updated')}` : t('book.updateFailed')}
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  )
}
