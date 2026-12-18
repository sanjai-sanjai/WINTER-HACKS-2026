import { motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnnapurnaAvatar, type AnnapurnaMood } from '../annapurna/AnnapurnaAvatar'
import { api } from '../api'
import type { LiveNote, LiveQA, ObserveResponse } from '../api/types'
import { useT } from '../i18n/LanguageProvider'
import { captureAnswer } from '../live/answers'
import { createObserveLoop } from '../live/observeLoop'
import { shouldAskQuestion } from '../live/questionFilter'
import { createSilenceDetector } from '../live/silence'
import { speakText } from '../live/speak'
import { useTranscribeStream } from '../live/useTranscribeStream'
import { Button } from '../ui/Button'
import { DetectionOverlay } from '../vision/DetectionOverlay'
import { CameraErrorCard } from './CameraErrorCard'
import { dataUrlToBlob, loadDraft } from './draft'
import { NotesPanel } from './NotesPanel'
import { QuestionBubble } from './QuestionBubble'
import { useCamera } from './useCamera'
import { useRecorder } from './useRecorder'

const MAX_SEC = 12 * 60
const WARN_SEC = 10 * 60
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

type Phase = 'ready' | 'recording' | 'uploading' | 'uploadFailed'

/** Where live speech comes from. Replaced by Amazon Transcribe Streaming in Task 12. */
export interface TranscriptSource {
  takeDelta(): string
}

export function RecordPage({ transcript }: { transcript?: TranscriptSource }) {
  const { draftId = '' } = useParams()
  const draft = useMemo(() => loadDraft(draftId), [draftId])
  const t = useT()
  const navigate = useNavigate()
  const cam = useCamera()
  const rec = useRecorder(cam.stream)
  // Live listening via Amazon Transcribe Streaming (tests inject their own transcript source).
  const listening = useTranscribeStream(cam.stream, rec.recording && !transcript)
  const words: TranscriptSource = transcript ?? listening.source

  const [phase, setPhase] = useState<Phase>('ready')
  const [notes, setNotes] = useState<LiveNote[]>([])
  const [ingredients, setIngredients] = useState<string[]>([])
  const [question, setQuestion] = useState<string | null>(null)
  const [mood, setMood] = useState<AnnapurnaMood>('idle')
  const [progress, setProgress] = useState(0)
  const blobRef = useRef<Blob | null>(null)

  // Live state the observe loop reads without re-creating itself.
  const live = useRef({ notes: [] as LiveNote[], qa: [] as LiveQA[], lastQuestionAt: -999, elapsed: 0 })
  live.current.elapsed = rec.elapsedSec

  const flashMood = useCallback((m: AnnapurnaMood, ms = 2200) => {
    setMood(m)
    window.setTimeout(() => setMood('listening'), ms)
  }, [])

  const addNotes = useCallback((add: LiveNote[]) => {
    if (!add.length) return
    const seen = new Set(live.current.notes.map((n) => n.text.toLowerCase()))
    const fresh = add.filter((n) => !seen.has(n.text.toLowerCase()))
    if (!fresh.length) return
    live.current.notes = [...live.current.notes, ...fresh]
    setNotes(live.current.notes)
  }, [])

  const onResult = useCallback(
    (r: ObserveResponse) => {
      const at = live.current.elapsed
      const before = live.current.notes.length
      addNotes(r.notes.map((n, i) => ({ id: `n-${at}-${i}`, text: n.text, kind: n.kind, atSec: at })))
      if (r.ingredients.length) setIngredients((prev) => [...prev.filter((x) => !r.ingredients.includes(x)), ...r.ingredients])
      const q = r.question
      const recent = live.current.qa.map((x) => x.question)
      if (q && shouldAskQuestion(q, recent, at - live.current.lastQuestionAt)) {
        live.current.qa = [...live.current.qa, { question: q, askedAtSec: at }]
        live.current.lastQuestionAt = at
        setQuestion(q)
        setMood('asking')
        speakText(q, api).finally(() => setMood('listening'))
        window.setTimeout(() => setQuestion((cur) => (cur === q ? null : cur)), 12000)
      } else if (live.current.notes.length > before) {
        flashMood('noticing')
      }
    },
    [addNotes, flashMood],
  )

  // Take speech since the last call; the first reply after a question becomes its answer.
  const takeTranscriptDelta = useCallback(() => {
    const delta = words.takeDelta()
    const { qa, note } = captureAnswer(live.current.qa, delta, live.current.elapsed)
    if (note) {
      live.current.qa = qa
      addNotes([note])
      setQuestion(null)
    }
    return delta
  }, [words, addNotes])

  useEffect(() => {
    cam.start()
  }, [cam.start])

  // The observe loop + silence detector live only while recording.
  useEffect(() => {
    if (phase !== 'recording' || !cam.stream) return
    let silence: ReturnType<typeof createSilenceDetector> | null = null
    try {
      silence = createSilenceDetector(cam.stream)
    } catch {
      silence = null
    }
    const loop = createObserveLoop({
      api,
      captureJpeg: () => cam.captureJpeg(),
      takeTranscriptDelta,
      silentForSec: () => silence?.silentForSec() ?? 0,
      getState: () => ({
        notes: live.current.notes.map((n) => n.text),
        recentQuestions: live.current.qa.map((q) => q.question),
        secondsSinceLastQuestion: live.current.elapsed - live.current.lastQuestionAt,
        elapsedSec: live.current.elapsed,
      }),
      onResult,
    })
    loop.start()
    return () => {
      loop.stop()
      silence?.close()
    }
  }, [phase, cam.stream, cam.captureJpeg, takeTranscriptDelta, onResult])

  const upload = useCallback(async () => {
    if (!draft || !blobRef.current) return
    setPhase('uploading')
    setMood('thinking')
    try {
      const video = blobRef.current
      const { recipeId, videoUploadUrl, teacherPhotoUploadUrl } = await api.createRecipe({
        dishName: draft.dishName,
        teacherName: draft.teacherName,
        teacherRelation: draft.teacherRelation,
        videoMime: video.type || 'video/webm',
      })
      await api.uploadFile(teacherPhotoUploadUrl, dataUrlToBlob(draft.teacherPhotoDataUrl))
      await api.uploadFile(videoUploadUrl, video, setProgress)
      await api.finishRecording(recipeId, {
        liveNotes: live.current.notes,
        liveQA: live.current.qa,
        durationSec: live.current.elapsed,
      })
      cam.stop()
      navigate(`/recipes/${recipeId}/processing`, { replace: true })
    } catch {
      setPhase('uploadFailed')
      setMood('thinking')
    }
  }, [draft, cam, navigate])

  const stop = useCallback(async () => {
    blobRef.current = await rec.stop()
    await upload()
  }, [rec, upload])

  const startRecording = () => {
    if (rec.start()) {
      setPhase('recording')
      setMood('listening')
    }
  }

  // Hard cap so the pipeline never gets an over-long video.
  useEffect(() => {
    if (phase === 'recording' && rec.elapsedSec >= MAX_SEC) stop()
  }, [phase, rec.elapsedSec, stop])

  if (!draft) return <Navigate to="/record" replace />

  return (
    <main className="fixed inset-0 overflow-hidden bg-black text-cream">
      <video ref={cam.videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted autoPlay />
      <DetectionOverlay videoRef={cam.videoRef} enabled={!!cam.stream && phase !== 'uploading'} extraLabels={ingredients} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/70 to-transparent" />

      {/* Annapurna + her notes, top-left */}
      <div className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] flex max-h-[58%] w-[min(62%,22rem)] flex-col gap-2 lg:w-96">
        <div className="flex items-start gap-2">
          <AnnapurnaAvatar mood={mood} size="sm" />
          <div className="pt-1">
            <p className="font-display text-xl leading-none text-marigold drop-shadow">Annapurna</p>
            <p className="mt-1 text-xs text-cream/80">
              {draft.dishName} · {draft.teacherRelation}
            </p>
          </div>
        </div>
        {phase !== 'ready' && <NotesPanel notes={notes} />}
      </div>

      {/* Her question, top-right on phones */}
      <div className="absolute right-3 top-[max(5.5rem,env(safe-area-inset-top))] flex justify-end lg:top-6">
        <QuestionBubble question={question} />
      </div>

      {cam.error && (
        <div className="absolute inset-0 grid place-items-center bg-night/90 p-5">
          <CameraErrorCard error={cam.error} onRetry={cam.start} />
        </div>
      )}

      {phase === 'ready' && !cam.error && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute inset-x-4 bottom-32 mx-auto max-w-md rounded-3xl bg-cream/95 p-4 text-ink shadow-2xl"
        >
          {t('live.intro')}
        </motion.div>
      )}

      {(phase === 'uploading' || phase === 'uploadFailed') && (
        <div className="absolute inset-0 grid place-items-center bg-night/85 p-6 text-center">
          <div className="flex max-w-sm flex-col items-center gap-4">
            <AnnapurnaAvatar mood="thinking" size="md" />
            {phase === 'uploading' ? (
              <>
                <p className="font-display text-2xl text-marigold">{t('live.uploading')}</p>
                <div className="h-3 w-64 overflow-hidden rounded-full bg-white/15">
                  <motion.div className="h-full bg-marigold" animate={{ width: `${progress}%` }} />
                </div>
              </>
            ) : (
              <>
                <p role="alert">{t('live.uploadFailed')}</p>
                <Button onClick={upload}>{t('live.retryUpload')}</Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Bottom controls */}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {phase === 'ready' ? (
          <>
            <Button variant="ghost" className="text-cream!" onClick={() => navigate('/record')}>
              ← {t('live.backToSetup')}
            </Button>
            <button
              onClick={startRecording}
              disabled={!cam.stream}
              aria-label={t('live.start')}
              className="grid h-20 w-20 place-items-center rounded-full border-4 border-cream/90 transition active:scale-90 disabled:opacity-40"
            >
              <span className="h-14 w-14 rounded-full bg-chilli" />
            </button>
            <span className="w-16" />
          </>
        ) : phase === 'recording' ? (
          <>
            <span className="flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 font-mono text-lg tabular-nums">
              <motion.span
                className="h-3 w-3 rounded-full bg-chilli"
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
              {fmt(rec.elapsedSec)}
              {listening.status !== 'off' && (
                <span
                  title={t(`live.listen.${listening.status}`)}
                  aria-label={t(`live.listen.${listening.status}`)}
                  className={`ml-1 text-base ${listening.status === 'live' ? '' : 'opacity-40'}`}
                >
                  {listening.status === 'error' ? '🔇' : '🎙️'}
                </span>
              )}
            </span>
            <button
              onClick={stop}
              aria-label={t('live.stop')}
              className="grid h-20 w-20 place-items-center rounded-full border-4 border-cream/90 transition active:scale-90"
            >
              <span className="h-8 w-8 rounded-lg bg-chilli" />
            </button>
            <span className="w-16 text-right text-xs text-cream/80">{rec.elapsedSec >= WARN_SEC ? t('live.longWarning') : ''}</span>
          </>
        ) : null}
      </div>
    </main>
  )
}
