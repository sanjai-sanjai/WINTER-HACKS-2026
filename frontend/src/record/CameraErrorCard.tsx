import { AnnapurnaAvatar } from '../annapurna/AnnapurnaAvatar'
import { useT } from '../i18n/LanguageProvider'
import { Button } from '../ui/Button'
import type { CameraError } from './useCamera'

export function CameraErrorCard({ error, onRetry }: { error: CameraError; onRetry(): void }) {
  const t = useT()
  return (
    <div role="alert" className="mx-auto flex max-w-sm flex-col items-center gap-4 rounded-3xl bg-cream p-6 text-center text-ink shadow-2xl">
      <AnnapurnaAvatar mood="thinking" size="md" />
      <h2 className="font-display text-2xl text-chilli">{t('camera.denied.title')}</h2>
      <p className="text-ink/75">{t(`camera.${error}.body`)}</p>
      {error !== 'unsupported' && <Button onClick={onRetry}>{t('camera.retry')}</Button>}
    </div>
  )
}
