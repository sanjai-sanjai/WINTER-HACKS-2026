import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ANNAPURNA_FACE } from '../annapurna/AnnapurnaAvatar'
import { useT } from '../i18n/LanguageProvider'
import { Button } from '../ui/Button'
import { Icon, type IconName } from '../ui/icons'
import { prewarmVision } from '../vision/objectDetector'
import { deviceStatus, requestDevice, type DeviceKind, type DeviceStatus } from './deviceStatus'
import { fileToSmallDataUrl, saveDraft } from './draft'

const RELATIONS = ['Nani', 'Dadi', 'Maa', 'Mausi', 'Bua', 'Chachi', 'Papa', 'Nana', 'Dada']

const field =
  'mt-2 w-full rounded-2xl border-[1.5px] border-line bg-paper px-5 py-3.5 text-lg text-ink outline-none transition placeholder:text-ink/35 focus:border-ember'

function DeviceRow({ kind, icon }: { kind: DeviceKind; icon: IconName }) {
  const t = useT()
  const [status, setStatus] = useState<DeviceStatus>('ask')
  useEffect(() => {
    let alive = true
    deviceStatus(kind).then((s) => alive && setStatus(s))
    return () => {
      alive = false
    }
  }, [kind])
  const tone = status === 'ready' ? 'text-leaf' : status === 'ask' ? 'text-ember' : 'text-chilli'
  return (
    <li>
      <button
        type="button"
        disabled={status === 'ready'}
        onClick={async () => setStatus(await requestDevice(kind))}
        className="flex w-full items-center gap-4 rounded-2xl border-[1.5px] border-line/80 bg-paper/70 px-5 py-3.5 text-left text-lg disabled:cursor-default"
      >
        <Icon name={icon} className="h-7 w-7" />
        <span className="flex-1">{t(`setup.device.${kind}`)}</span>
        <span className={`flex items-center gap-2 font-medium ${tone}`}>
          {status === 'ready' ? (
            <span className="grid h-7 w-7 place-items-center rounded-full bg-leaf text-white">
              <Icon name="check" className="h-4.5 w-4.5" strokeWidth={2.6} />
            </span>
          ) : null}
          {t(`setup.device.${status}`)}
        </span>
      </button>
    </li>
  )
}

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

  return (
    <main className="mx-auto max-w-2xl px-5 pt-3">
      <h1 className="font-display text-[2.6rem] font-bold leading-[1.02] sm:text-6xl">{t('setup.title')}</h1>
      <p className="mt-2 text-lg">{t('setup.lede')}</p>

      <form onSubmit={onSubmit} className="mt-7">
        <div className="flex items-center gap-6">
          <label className="relative grid h-32 w-32 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border-[1.5px] border-dashed border-ember/60 bg-paper focus-within:ring-4 focus-within:ring-ember/25 sm:h-36 sm:w-36">
            {photo ? (
              <img src={photo} alt={t('setup.photoAlt')} className="h-full w-full object-cover" />
            ) : (
              <Icon name="camera" className="h-10 w-10 text-ember/70" />
            )}
            <input
              type="file"
              accept="image/*"
              capture="user"
              className="sr-only"
              aria-label={photo ? t('setup.changePhoto') : t('setup.addPhoto')}
              onChange={(e) => onPhoto(e.target.files?.[0])}
            />
          </label>
          <div>
            <p className="text-xl font-semibold">{t('setup.photoTitle')}</p>
            <p aria-hidden className="mt-2 flex items-center gap-3 text-lg font-medium text-ember">
              <Icon name="camera" className="h-7 w-7" />
              <span className="border-b-[1.5px] border-ember">{photo ? t('setup.changePhoto') : t('setup.addPhoto')}</span>
            </p>
          </div>
        </div>

        <label className="mt-7 block text-lg">
          {t('setup.dish')}
          <input className={field} value={dishName} onChange={(e) => setDishName(e.target.value)} placeholder="Gajar ka Halwa" required />
        </label>
        <label className="mt-5 block text-lg">
          {t('setup.name')}
          <input className={field} value={teacherName} onChange={(e) => setTeacherName(e.target.value)} placeholder={t('setup.namePlaceholder')} required />
        </label>
        <label className="mt-5 block text-lg">
          {t('setup.relation')}
          <span className="relative block">
            <select className={`${field} appearance-none pr-12`} value={teacherRelation} onChange={(e) => setTeacherRelation(e.target.value)}>
              {RELATIONS.map((r) => (
                <option key={r} value={r}>
                  {r} ({t(`relation.${r}`)})
                </option>
              ))}
            </select>
            <Icon name="chevronDown" className="pointer-events-none absolute right-5 top-1/2 mt-1 h-6 w-6 -translate-y-1/2" />
          </span>
        </label>

        <h2 className="mt-9 flex items-center gap-5 font-display text-[1.9rem] font-bold">
          {t('setup.readyTitle')}
          <span aria-hidden className="h-px w-24 bg-ember/70" />
        </h2>
        <ul className="mt-3 space-y-3">
          <DeviceRow kind="camera" icon="camera" />
          <DeviceRow kind="microphone" icon="mic" />
        </ul>

        <div className="mt-6 flex items-center gap-5">
          <img src={ANNAPURNA_FACE} alt="" className="h-20 w-20 rounded-full object-cover" />
          <span aria-hidden className="h-12 w-px bg-ember/70" />
          <p className="text-lg">{t('setup.annapurnaLine')}</p>
        </div>

        <Button type="submit" icon="video" trail="arrowRight" className="mt-6 w-full text-xl" disabled={!ready}>
          {t('setup.start')}
        </Button>
        {!ready && <p className="mt-3 text-center text-ink-soft">{t('setup.needAll')}</p>}
      </form>
    </main>
  )
}
