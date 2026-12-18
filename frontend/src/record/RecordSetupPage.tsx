import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnnapurnaAvatar } from '../annapurna/AnnapurnaAvatar'
import { useT } from '../i18n/LanguageProvider'
import { Button } from '../ui/Button'
import { fileToSmallDataUrl, saveDraft } from './draft'
import { prewarmVision } from '../vision/objectDetector'

const RELATIONS = ['Nani', 'Dadi', 'Maa', 'Mausi', 'Bua', 'Papa']

export function RecordSetupPage() {
  const t = useT()
  const navigate = useNavigate()
  const [dishName, setDishName] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const [teacherRelation, setTeacherRelation] = useState('Nani')
  const [photo, setPhoto] = useState('')

  useEffect(prewarmVision, [])

  const ready = dishName.trim() && teacherName.trim() && photo

  async function onPhoto(file?: File) {
    if (file) setPhoto(await fileToSmallDataUrl(file))
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!ready) return
    const id = saveDraft({ dishName: dishName.trim(), teacherName: teacherName.trim(), teacherRelation, teacherPhotoDataUrl: photo })
    navigate(`/record/live/${id}`)
  }

  const input =
    'mt-1.5 w-full rounded-2xl border-2 border-saffron/25 bg-white px-4 py-3 text-lg outline-none transition focus:border-saffron focus:ring-4 focus:ring-saffron/15'

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <div className="flex items-center gap-4">
        <AnnapurnaAvatar mood="idle" size="sm" />
        <div>
          <h1 className="font-display text-3xl text-chilli">{t('setup.title')}</h1>
          <p className="text-ink/70">{t('setup.lede')}</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        <label className="block">
          <span className="font-semibold">{t('setup.dish')}</span>
          <input className={input} value={dishName} onChange={(e) => setDishName(e.target.value)} placeholder="Gajar ka Halwa" required />
        </label>

        <fieldset>
          <legend className="font-semibold">{t('setup.who')}</legend>
          <div className="mt-3 flex items-center gap-4">
            <label className="group relative grid h-24 w-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-dashed border-saffron/50 bg-white focus-within:ring-4 focus-within:ring-saffron/30">
              {photo ? (
                <img src={photo} alt={t('setup.photoAlt')} className="h-full w-full object-cover" />
              ) : (
                <span className="text-center text-xs font-medium text-saffron">
                  <span className="block text-2xl">📷</span>
                  {t('setup.addPhoto')}
                </span>
              )}
              <input
                type="file"
                accept="image/*"
                capture="user"
                className="sr-only"
                aria-label={t('setup.addPhoto')}
                onChange={(e) => onPhoto(e.target.files?.[0])}
              />
            </label>
            <input
              className={input}
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder={t('setup.namePlaceholder')}
              aria-label={t('setup.name')}
              required
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={t('setup.relation')}>
            {RELATIONS.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={teacherRelation === r}
                onClick={() => setTeacherRelation(r)}
                className={`rounded-full px-4 py-2 font-medium transition ${
                  teacherRelation === r ? 'bg-chilli text-cream' : 'bg-white text-ink/80 ring-1 ring-saffron/30'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </fieldset>

        <p className="rounded-2xl bg-cardamom/10 px-4 py-3 text-sm text-cardamom">🗣️ {t('setup.language')}</p>

        <Button type="submit" size="lg" className="w-full" disabled={!ready}>
          🎥 {t('setup.start')}
        </Button>
        {!ready && <p className="text-center text-sm text-ink/60">{t('setup.needAll')}</p>}
      </form>
    </main>
  )
}
