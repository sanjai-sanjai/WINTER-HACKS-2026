import { AnimatePresence, motion } from 'framer-motion'

export function QuestionBubble({ question }: { question: string | null }) {
  return (
    <AnimatePresence>
      {question && (
        <motion.div
          key={question}
          role="status"
          initial={{ opacity: 0, scale: 0.6, x: -20 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="relative max-w-[16rem] rounded-3xl rounded-tl-md bg-cream px-4 py-3 font-medium text-ink shadow-2xl"
        >
          <span className="mb-0.5 block text-xs font-semibold text-saffron">Annapurna asks</span>
          {question}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
