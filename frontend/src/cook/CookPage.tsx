import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnnapurnaAvatar, type AnnapurnaMood } from '../annapurna/AnnapurnaAvatar'
import { api } from '../api'
import type { CompareResult } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { speakText } from '../live/speak'
import { useRecipe } from '../recipes/useRecipe'
import { useCamera } from '../record/useCamera'
import { DetectionOverlay } from '../vision/DetectionOverlay'

const VERDICT_STYLE: Record<CompareResult['verdict'], { bg: string; icon: string; key: string }> = {
  looks_right: { bg: 'bg-cardamom', icon: '✅', key: 'cook.verdict.right' },
  not_yet: { bg: 'bg-turmeric text-ink', icon: '⏳', key: 'cook.verdict.notYet' },
  gone_too_far: { bg: 'bg-chilli', icon: '⚠️', key: 'cook.verdict.tooFar' },
}

type VoiceCmd = 'next' | 'back' | 'repeat'

/** Optional hands-free control; silently does nothing where the browser has no speech recognition. */
function useVoiceCommands(onCommand: (c: VoiceCmd) => void, enabled: boolean) {
  const cb = useRef(onCommand)
  cb.current = onCommand
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!enabled || !SR) return
    const rec = new SR()
    rec.lang = 'hi-IN'
    rec.continuous = true
    rec.interimResults = false
    let stopped = false
    rec.onresult = (e) => {
      const said = e.results[e.results.length - 1][0].transcript.toLowerCase()
      if (/\b(next|aage|agla|aagey)\b/.test(said)) cb.current('next')
      else if (/\b(back|peeche|pichla)\b/.test(said)) cb.current('back')
      else if (/\b(repeat|phir se|dobara)\b/.test(said)) cb.current('repeat')
    }
    rec.onend = () => !stopped && rec.start()
    try {
      rec.start()
    } catch {
      /* already started or not allowed */
    }
    return () => {
      stopped = true
      rec.stop()
    }
  }, [enabled])
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

export function CookPage() {
  const { id = '' } = useParams()
  const t = useT()
  const { recipe } = useRecipe(id)
  const cam = useCamera()
  const [idx, setIdx] = useState(0)
  const [done, setDone] = useState(false)
  const [mood, setMood] = useState<AnnapurnaMood>('idle')
  const [checking, setChecking] = useState(false)
  const [verdict, setVerdict] = useState<CompareResult | null>(null)

  const steps = recipe?.steps ?? []
  const step = steps[idx]

  useEffect(() => {
    cam.start()
  }, [cam.start])

  const say = useCallback((text: string) => {
    setMood('asking')
    speakText(text, api).finally(() => setMood('listening'))
  }, [])

  // Read each step aloud as it appears.
  useEffect(() => {
    if (step && !done) say(step.instruction)
  }, [step, done, say])

  const go = useCallback(
    (cmd: VoiceCmd) => {
      setVerdict(null)
      if (cmd === 'repeat' && step) return say(step.instruction)
      if (cmd === 'back') return setIdx((i) => Math.max(0, i - 1))
      if (idx >= steps.length - 1) {
        setDone(true)
        setMood('happy')
        return
      }
      setIdx((i) => i + 1)
    },
    [idx, steps.length, step, say],
  )

  useVoiceCommands(go, !!recipe && !done)

  async function check() {
    if (!step) return
    setChecking(true)
    setMood('thinking')
    try {
      const r = await api.compareStep(id, step.index, cam.captureJpeg(960, 0.8))
      setVerdict(r)
      say(r.advice)
    } catch {
      setVerdict({ verdict: 'not_yet', advice: t('cook.compareFailed') })
      setMood('listening')
    } finally {
      setChecking(false)
    }
  }

  if (!recipe) return <div className="fixed inset-0 grid place-items-center bg-night text-cream">…</div>

  return (
    <main className="fixed inset-0 overflow-hidden bg-night text-cream">
      <video ref={cam.videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted autoPlay />
      <DetectionOverlay videoRef={cam.videoRef} enabled={!!cam.stream && !done} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />

      <div className="absolute left-3 right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex items-center gap-2">
        <AnnapurnaAvatar mood={mood} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-none text-marigold">Annapurna</p>
          <p className="truncate text-xs text-cream/80">
            {recipe.dishName} · {t('cook.withYou')}
          </p>
        </div>
        <Link to={`/recipes/${id}`} className="rounded-full bg-black/40 px-3 py-1.5 text-sm" aria-label={t('cook.exit')}>
          ✕
        </Link>
      </div>

      {cam.error && !done && (
        <p className="absolute inset-x-4 top-24 rounded-2xl bg-night/80 p-3 text-center text-sm text-cream/90">{t('cook.noCamera')}</p>
      )}

      <AnimatePresence mode="wait">
        {done ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-x-4 bottom-6 mx-auto max-w-md rounded-3xl bg-cream p-6 text-center text-ink shadow-2xl"
          >
            <p className="font-display text-4xl text-chilli">{t('cook.done.title')}</p>
            <p className="mt-2 text-ink/75">{t('cook.done.body').replace('{name}', recipe.teacher.relation)}</p>
            <Link to={`/recipes/${id}`} className="mt-5 inline-flex rounded-full bg-gradient-to-r from-saffron to-chilli px-6 py-3 font-semibold text-white">
              {t('cook.done.back')}
            </Link>
          </motion.div>
        ) : (
          step && (
            <motion.section
              key={step.index}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              className="absolute inset-x-0 bottom-0 rounded-t-[2rem] bg-cream p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[26rem] sm:rounded-[2rem]"
            >
              <div className="flex items-start gap-3">
                <img src={step.frameUrl} alt={step.visualCue} className="h-20 w-24 shrink-0 rounded-xl object-cover ring-2 ring-turmeric" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-saffron">
                    {t('cook.stepOf').replace('{n}', String(idx + 1)).replace('{total}', String(steps.length))}
                  </p>
                  <p className="mt-0.5 text-lg font-medium leading-snug">{step.instruction}</p>
                  <p className="mt-1 text-sm italic text-ink/60">
                    {recipe.teacher.relation}: “{step.visualCue}”
                  </p>
                </div>
              </div>

              <AnimatePresence>
                {verdict && (
                  <motion.p
                    role="status"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`mt-3 rounded-2xl px-4 py-3 text-white ${VERDICT_STYLE[verdict.verdict].bg}`}
                  >
                    <span className="font-semibold">
                      {VERDICT_STYLE[verdict.verdict].icon} {t(VERDICT_STYLE[verdict.verdict].key)}
                    </span>{' '}
                    {verdict.advice}
                  </motion.p>
                )}
              </AnimatePresence>

              <button
                onClick={check}
                disabled={checking || !cam.stream}
                className="mt-4 w-full rounded-full bg-night py-3.5 text-lg font-semibold text-marigold transition active:scale-95 disabled:opacity-50"
              >
                {checking ? t('cook.checking') : `📸 ${t('cook.check')}`}
              </button>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button onClick={() => go('back')} disabled={idx === 0} className="rounded-full bg-white py-3 font-semibold ring-1 ring-saffron/30 disabled:opacity-40">
                  ← {t('cook.back')}
                </button>
                <button onClick={() => go('repeat')} className="rounded-full bg-white py-3 font-semibold ring-1 ring-saffron/30" aria-label={t('cook.repeat')}>
                  🔊
                </button>
                <button onClick={() => go('next')} className="rounded-full bg-gradient-to-r from-saffron to-chilli py-3 font-semibold text-white">
                  {idx >= steps.length - 1 ? t('cook.finish') : `${t('cook.next')} →`}
                </button>
              </div>
              <p className="mt-2 text-center text-xs text-ink/50">{t('cook.voiceHint')}</p>
            </motion.section>
          )
        )}
      </AnimatePresence>
    </main>
  )
}
