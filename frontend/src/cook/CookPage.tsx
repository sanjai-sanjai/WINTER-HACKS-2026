import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnnapurnaAvatar, ANNAPURNA_FACE, type AnnapurnaMood } from '../annapurna/AnnapurnaAvatar'
import { BackButton, NavBar, Wordmark } from '../app/NavBar'
import { api } from '../api'
import type { CompareResult } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { speakText } from '../live/speak'
import { useRecipe } from '../recipes/useRecipe'
import { useCamera } from '../record/useCamera'
import { Button } from '../ui/Button'
import { parseVoiceCommand, type VoiceCmd } from './voiceCommand'
import { Icon } from '../ui/icons'
import { DetectionOverlay } from '../vision/DetectionOverlay'

const VERDICT_STYLE: Record<CompareResult['verdict'], { card: string; icon: 'check' | 'alert'; key: string }> = {
  looks_right: { card: 'bg-[#e4efd3]', icon: 'check', key: 'cook.verdict.right' },
  not_yet: { card: 'bg-ghee', icon: 'alert', key: 'cook.verdict.notYet' },
  gone_too_far: { card: 'bg-[#f9d3c4]', icon: 'alert', key: 'cook.verdict.tooFar' },
}

const MEMORIES_KEY = 'andaaz.memories'

/** Keep a small record of each time you cooked a family recipe (on this device only). */
function saveMemory(recipeId: string, photo: string | null) {
  try {
    const list = JSON.parse(localStorage.getItem(MEMORIES_KEY) ?? '[]') as unknown[]
    list.unshift({ recipeId, at: new Date().toISOString(), photo })
    localStorage.setItem(MEMORIES_KEY, JSON.stringify(list.slice(0, 20)))
  } catch {
    /* storage full or blocked: the memory just isn't kept */
  }
}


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
      const cmd = parseVoiceCommand(e.results[e.results.length - 1][0].transcript)
      if (cmd) cb.current(cmd)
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
  const navigate = useNavigate()
  const { recipe } = useRecipe(id)
  const cam = useCamera()
  const [idx, setIdx] = useState(0)
  const [done, setDone] = useState(false)
  const [mood, setMood] = useState<AnnapurnaMood>('idle')
  const [speech, setSpeech] = useState('')
  const [checking, setChecking] = useState(false)
  const [verdict, setVerdict] = useState<CompareResult | null>(null)
  const [yourPan, setYourPan] = useState<string | null>(null)
  const [dishPhoto, setDishPhoto] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const steps = recipe?.steps ?? []
  const step = steps[idx]

  useEffect(() => {
    cam.start()
  }, [cam.start])

  const say = useCallback((text: string) => {
    setSpeech(text)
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
      setYourPan(null)
      if (cmd === 'repeat' && step) return say(step.instruction)
      if (cmd === 'back') return setIdx((i) => Math.max(0, i - 1))
      if (idx >= steps.length - 1) {
        // The finished dish is in front of the camera: keep it as the memory photo.
        const jpeg = cam.captureJpeg(960, 0.8)
        setDishPhoto(jpeg ? `data:image/jpeg;base64,${jpeg}` : null)
        cam.stop()
        setDone(true)
        setMood('happy')
        return
      }
      setIdx((i) => i + 1)
    },
    [idx, steps.length, step, say, cam],
  )

  useVoiceCommands(go, !!recipe && !done)

  async function check() {
    if (!step) return
    setChecking(true)
    setMood('thinking')
    const jpeg = cam.captureJpeg(960, 0.8)
    setYourPan(jpeg ? `data:image/jpeg;base64,${jpeg}` : null)
    try {
      const r = await api.compareStep(id, step.index, jpeg)
      setVerdict(r)
      say(r.advice)
    } catch {
      setVerdict({ verdict: 'not_yet', advice: t('cook.compareFailed') })
      setMood('listening')
    } finally {
      setChecking(false)
    }
  }

  async function share() {
    if (!recipe) return
    const text = t('done.shareText').replace('{relation}', recipe.teacher.relation).replace('{dish}', recipe.dishName)
    try {
      if (navigator.share) await navigator.share({ title: recipe.dishName, text, url: location.origin + `/recipes/${recipe.id}` })
      else await navigator.clipboard?.writeText(`${text} ${location.origin}/recipes/${recipe.id}`)
    } catch {
      /* the person closed the share sheet */
    }
  }

  if (!recipe) return <div className="fixed inset-0 grid place-items-center bg-night text-white">…</div>

  if (done) {
    const photo = dishPhoto ?? recipe.heroImageUrl
    const journey = [
      t('done.steps').replace('{n}', String(steps.length)).replace('{total}', String(steps.length)),
      t('done.family').replace('{relation}', recipe.teacher.relation),
      dishPhoto ? t('done.photo') : null,
    ].filter(Boolean) as string[]
    return (
      <div className="min-h-screen pb-28">
        <NavBar />
        <main className="mx-auto max-w-2xl px-3 pt-2 sm:px-5">
          <motion.article
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="paper rounded-[1.75rem] px-4 pb-6 pt-6 shadow-[0_24px_50px_-30px_rgba(90,40,10,0.55)] ring-1 ring-line/50 sm:px-7"
          >
            <header className="border-l-[3px] border-ember pl-5">
              <h1 className="font-display text-[2.4rem] font-bold leading-[1.02] sm:text-5xl">{t('done.title')}</h1>
              <p className="mt-2 text-lg">
                {t('done.sub').replace('{relation}', recipe.teacher.relation).replace('{dish}', recipe.dishName)}
              </p>
            </header>
            {photo && (
              <img
                src={photo}
                alt={t('done.photoAlt').replace('{dish}', recipe.dishName)}
                className="mt-5 aspect-[4/3] w-full rounded-2xl object-cover"
              />
            )}
            <div className="mt-5 flex items-center gap-4">
              <img src={ANNAPURNA_FACE} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover" />
              <span aria-hidden className="h-12 w-px bg-ember/50" />
              <button
                type="button"
                onClick={() => say(t('done.cheer'))}
                className="flex flex-1 items-center justify-between gap-3 rounded-full bg-ember-wash/80 px-5 py-3 text-left text-lg italic"
              >
                {t('done.cheer')}
                <Icon name="speaker" className="h-7 w-7 shrink-0 text-ember" />
              </button>
            </div>

            <h2 className="mt-6 flex items-center gap-3 font-display text-[1.8rem] font-bold">
              <Icon name="list" className="h-8 w-8 text-ember" />
              {t('done.journey')}
            </h2>
            <ul className="mt-2 divide-y divide-line/70">
              {journey.map((line) => (
                <li key={line} className="flex items-center gap-4 py-3 text-lg">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-leaf text-white">
                    <Icon name="check" className="h-5 w-5" strokeWidth={2.6} />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center gap-4 border-t border-line/70 pt-4">
              <img src={recipe.teacher.photoUrl} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
              <span aria-hidden className="h-10 w-px bg-ember/50" />
              <p className="text-lg italic">
                {t('done.inspired')} {recipe.teacher.relation} · {recipe.teacher.name}
              </p>
            </div>

            <Button
              icon="bookmark"
              trail="arrowRight"
              className="mt-6 w-full font-display text-xl!"
              onClick={() => {
                saveMemory(recipe.id, dishPhoto)
                setSaved(true)
                window.setTimeout(() => navigate(`/recipes/${recipe.id}`), 900)
              }}
              disabled={saved}
            >
              {saved ? t('done.saved') : t('done.save')}
            </Button>
            <Button variant="outline" icon="share" className="mt-3 w-full justify-center font-display text-xl! text-ember!" onClick={share}>
              {t('done.share')}
            </Button>
          </motion.article>
        </main>
      </div>
    )
  }

  const last = idx >= steps.length - 1

  return (
    <main className="fixed inset-0 overflow-hidden bg-night text-white">
      <video ref={cam.bindVideo} className="absolute inset-0 h-full w-full object-cover" playsInline muted autoPlay />
      <DetectionOverlay videoRef={cam.videoRef} enabled={!!cam.stream} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-black/70 via-black/35 to-transparent" />

      <header className="absolute inset-x-0 top-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <BackButton tone="light" fallback={`/recipes/${id}`} />
          <Wordmark tone="light" />
          <p className="ml-auto mr-auto pr-6 font-display text-2xl font-semibold">
            {t('cook.stepOf').replace('{n}', String(idx + 1)).replace('{total}', String(steps.length))}
          </p>
          <span title={t('cook.voiceHint')} className="text-white/90">
            <Icon name="mic" className="h-7 w-7" />
          </span>
        </div>
        <div className="mt-3 flex gap-2" aria-hidden>
          {steps.map((s, i) => (
            <span key={s.index} className={`h-1.5 flex-1 rounded-full ${i < idx ? 'bg-ember-hi' : i === idx ? 'bg-[#f5a982]' : 'bg-white/30'}`} />
          ))}
        </div>
        <div className="mt-4 flex items-start gap-3">
          <AnnapurnaAvatar mood={mood} size="sm" className="sm:h-24! sm:w-24!" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 border-l border-white/50 pl-3 text-[0.95rem] italic text-white/95">
              <Icon name="wave" className="h-5 w-5" />
              {mood === 'asking' ? t('cook.speaking') : mood === 'thinking' ? t('cook.checking') : t('cook.withYou')}
            </p>
            <AnimatePresence mode="wait">
              {speech && (
                <motion.p
                  key={speech}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-2 line-clamp-3 rounded-[1.3rem] rounded-tl-md bg-paper/95 px-4 py-2.5 text-[1.05rem] italic leading-snug text-ink shadow-xl"
                >
                  {speech}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {cam.error && <p className="absolute inset-x-4 top-56 rounded-2xl bg-night/80 p-3 text-center text-sm text-white/90">{t('cook.noCamera')}</p>}

      {step && (
          <motion.section
            key={step.index}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute inset-x-0 bottom-0 max-h-[62vh] overflow-y-auto rounded-t-[1.75rem] bg-paper px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-5 text-ink shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[28rem] sm:rounded-[1.75rem]"
          >
            <div className="flex items-start gap-3">
              <h2 className="min-w-0 flex-1 border-l-[3px] border-ember pl-3 font-display text-[1.45rem] font-bold leading-snug">{step.instruction}</h2>
              <button
                type="button"
                onClick={() => go('repeat')}
                aria-label={t('cook.repeat')}
                className="flex shrink-0 items-center gap-1.5 rounded-xl border-[1.5px] border-ember/70 px-3 py-1.5 font-medium text-ember"
              >
                <Icon name="speaker" className="h-5 w-5" />
                {t('cook.repeatShort')}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <figure>
                <img src={step.frameUrl} alt={step.visualCue} className="aspect-[4/3] w-full rounded-xl object-cover" />
                <figcaption className="mt-1 text-center">{t('cook.reference').replace('{relation}', recipe.teacher.relation)}</figcaption>
              </figure>
              <figure>
                {yourPan ? (
                  <img src={yourPan} alt={t('cook.yourPan')} className="aspect-[4/3] w-full rounded-xl object-cover" />
                ) : (
                  <div className="grid aspect-[4/3] w-full place-items-center rounded-xl border-[1.5px] border-dashed border-line px-3 text-center text-sm text-ink-soft">
                    {t('cook.yourPanHint')}
                  </div>
                )}
                <figcaption className="mt-1 text-center">{t('cook.yourPan')}</figcaption>
              </figure>
            </div>

            <AnimatePresence>
              {verdict && (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`mt-3 flex items-center gap-4 rounded-2xl px-4 py-3 ${VERDICT_STYLE[verdict.verdict].card}`}
                >
                  <Icon name={VERDICT_STYLE[verdict.verdict].icon} className="h-10 w-10 shrink-0 text-ember" />
                  <span aria-hidden className="h-10 w-px shrink-0 bg-ember/40" />
                  <div>
                    <p className="font-display text-xl font-bold">{t(VERDICT_STYLE[verdict.verdict].key)}</p>
                    <p className="leading-snug">{verdict.advice}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Button
              variant="outline"
              size="md"
              icon="camera"
              onClick={check}
              disabled={checking || !cam.stream}
              className="mt-3 w-full justify-center font-display text-xl! text-ember!"
            >
              {checking ? t('cook.checking') : t('cook.check')}
            </Button>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={() => go('back')}
                disabled={idx === 0}
                aria-label={t('cook.back')}
                className="grid w-16 shrink-0 place-items-center rounded-2xl border-[1.5px] border-line bg-paper disabled:opacity-40"
              >
                <Icon name="chevronLeft" className="h-7 w-7" />
              </button>
              <Button trail="arrowRight" onClick={() => go('next')} className="flex-1 font-display text-2xl!">
                {last ? t('cook.finish') : t('cook.next')}
              </Button>
            </div>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-center italic text-ink-soft">
              <Icon name="mic" className="h-5 w-5" />
              {t('cook.voiceHint')}
            </p>
          </motion.section>
        )}
    </main>
  )
}
