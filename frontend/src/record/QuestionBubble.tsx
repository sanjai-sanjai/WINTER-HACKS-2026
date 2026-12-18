import { AnimatePresence, motion } from 'framer-motion'
import { Icon } from '../ui/icons'

export function QuestionBubble({ question }: { question: string | null }) {
  return (
    <AnimatePresence>
      {question && (
        <motion.div
          key={question}
          role="status"
          initial={{ opacity: 0, scale: 0.7, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="flex max-w-[22rem] items-start gap-2.5 rounded-[1.4rem] bg-paper/95 px-4 py-2.5 text-[1.05rem] font-medium leading-snug text-ink shadow-2xl"
        >
          <Icon name="speaker" className="mt-0.5 h-5 w-5 shrink-0 text-ember-hi" />
          <span>{question}</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
