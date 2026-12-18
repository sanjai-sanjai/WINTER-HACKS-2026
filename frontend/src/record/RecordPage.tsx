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
import { BackButton, Wordmark } from '../app/NavBar'
import { Button } from '../ui/Button'
import { Icon } from '../ui/icons'
import { DetectionOverlay } from '../vision/DetectionOverlay'
import { CameraErrorCard } from './CameraErrorCard'
import { dataUrlToBlob, loadDraft } from './draft'
import { IngredientsPanel, NotesPanel } from './NotesPanel'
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
  const [voiceOn, setVoiceOn] = useState(true)
  const voiceRef = useRef(true)
  voiceRef.current = voiceOn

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
        if (voiceRef.current) speakText(q, api).finally(() => setMood('listening'))
        else window.setTimeout(() => setMood('listening'), 2500)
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

  const recording = phase === 'recording'
  const statusLine = recording
    ? listening.status === 'error'
      ? t('live.status.watching')
      : listening.status === 'live'
        ? t('live.status.listening')
        : t('live.status.connecting')
    : t('live.status.ready')

  return (
    <main className="fixed inset-0 overflow-hidden bg-black text-white">
      <video ref={cam.bindVideo} className="absolute inset-0 h-full w-full object-cover" playsInline muted autoPlay />
      <DetectionOverlay videoRef={cam.videoRef} enabled={!!cam.stream && phase !== 'uploading'} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/65 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/75 to-transparent" />

      {/* Top bar: back · wordmark · REC timer · listening mic */}
      <header className="absolute inset-x-0 top-0 flex items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <BackButton tone="light" fallback="/record" />
        <Wordmark tone="light" />
        <div className="ml-auto flex items-center gap-4">
          {recording && (
            <span className="flex items-center gap-2 text-xl font-medium tabular-nums" aria-label={`${t('live.rec')} ${fmt(rec.elapsedSec)}`}>
              <motion.span className="h-3.5 w-3.5 rounded-full bg-[#ff3b30]" animate={{ opacity: [1, 0.25, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
              {t('live.rec')} {fmt(rec.elapsedSec)}
            </span>
          )}
          <span
            title={t(`live.listen.${recording ? listening.status === 'off' ? 'connecting' : listening.status : 'connecting'}`)}
            className={`grid h-10 w-10 place-items-center ${recording && listening.status === 'live' ? 'text-white' : 'text-white/45'}`}
          >
            <Icon name="mic" className="h-7 w-7" />
          </span>
        </div>
      </header>

      {/* Annapurna + status, question, notes (left) and ingredients (right) */}
      <div className="absolute inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] px-4">
        <div className="flex items-center gap-3">
          <AnnapurnaAvatar mood={mood} size="sm" className="sm:h-20! sm:w-20!" />
          <span className="flex items-center gap-2 text-base text-white/95 drop-shadow">
            <Icon name="wave" className={`h-6 w-6 ${recording ? 'animate-pulse' : ''}`} />
            {statusLine}
          </span>
        </div>
        <div className="mt-2 flex justify-center">
          <QuestionBubble question={question} />
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="max-h-[38vh] w-[min(52%,17rem)]">{phase !== 'ready' && <NotesPanel notes={notes} />}</div>
          <IngredientsPanel items={ingredients} />
        </div>
      </div>

      {cam.error && (
        <div className="absolute inset-0 grid place-items-center bg-night/90 p-5">
          <CameraErrorCard error={cam.error} onRetry={() => cam.start()} />
        </div>
      )}

      {phase === 'ready' && !cam.error && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute inset-x-4 bottom-48 mx-auto flex max-w-md items-start gap-3 rounded-3xl bg-paper/95 p-4 text-ink shadow-2xl"
        >
          <span className="text-[1.05rem] leading-snug">{t('live.intro')}</span>
        </motion.div>
      )}

      {(phase === 'uploading' || phase === 'uploadFailed') && (
        <div className="absolute inset-0 grid place-items-center bg-night/85 p-6 text-center">
          <div className="flex max-w-sm flex-col items-center gap-4">
            <AnnapurnaAvatar mood="thinking" size="md" />
            {phase === 'uploading' ? (
              <>
                <p className="font-display text-2xl font-bold">{t('live.uploading')}</p>
                <div className="h-3 w-64 overflow-hidden rounded-full bg-white/15">
                  <motion.div className="h-full bg-ember-hi" animate={{ width: `${progress}%` }} />
                </div>
              </>
            ) : (
              <>
                <p role="alert">{t('live.uploadFailed')}</p>
                <Button size="md" onClick={upload}>
                  {t('live.retryUpload')}
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Bottom controls: her voice · record/stop · flip camera */}
      {(phase === 'ready' || recording) && (
        <div className="absolute inset-x-0 bottom-0 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {recording && rec.elapsedSec >= WARN_SEC && <p className="mb-2 text-center text-sm text-white/85">{t('live.longWarning')}</p>}
          <div className="mx-auto flex max-w-md items-center justify-between px-10">
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              aria-pressed={voiceOn}
              aria-label={t('live.voice')}
              className={`grid h-14 w-14 place-items-center rounded-full ${voiceOn ? 'text-white' : 'text-white/45'}`}
            >
              <Icon name="speaker" className="h-8 w-8" />
            </button>
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={recording ? stop : startRecording}
                disabled={!recording && !cam.stream}
                aria-label={recording ? t('live.stop') : t('live.start')}
                className="grid h-[5.5rem] w-[5.5rem] place-items-center rounded-full bg-white/90 p-[5px] shadow-2xl transition active:scale-90 disabled:opacity-40"
              >
                <span className="grid h-full w-full place-items-center rounded-full bg-[#e5251b]">
                  {recording ? <span className="h-8 w-8 rounded-md bg-white" /> : null}
                </span>
              </button>
              <span className="text-lg font-medium drop-shadow">{recording ? t('live.stop') : t('live.start')}</span>
            </div>
            <button
              type="button"
              onClick={() => cam.flip()}
              disabled={recording}
              aria-label={t('live.flip')}
              className="grid h-14 w-14 place-items-center rounded-full text-white disabled:opacity-35"
            >
              <Icon name="flip" className="h-9 w-9" />
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
