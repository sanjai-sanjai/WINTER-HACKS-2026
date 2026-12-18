import { AnimatePresence, motion } from 'framer-motion'
import { useT } from '../i18n/LanguageProvider'

/** Small floating shimmer shown while a recipe re-loads in a new language. The old text stays visible underneath. */
export function TranslatingChip({ show }: { show: boolean }) {
  const t = useT()
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="status"
          aria-label={t('recipe.translating')}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="fixed left-1/2 top-20 z-40 -translate-x-1/2 overflow-hidden rounded-full bg-night px-4 py-2 text-sm font-medium text-marigold shadow-lg"
        >
          <span className="relative z-10">🌐 {t('recipe.translating')}</span>
          <span aria-hidden className="absolute inset-0 -translate-x-full animate-[shimmer_1.2s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
