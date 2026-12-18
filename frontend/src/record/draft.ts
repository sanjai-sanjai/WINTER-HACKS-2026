export interface RecordDraft {
  dishName: string
  teacherName: string
  teacherRelation: string
  teacherPhotoDataUrl: string
}

const key = (id: string) => `andaaz.draft.${id}`

export function saveDraft(d: RecordDraft): string {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  sessionStorage.setItem(key(id), JSON.stringify(d))
  return id
}

export function loadDraft(id: string): RecordDraft | null {
  const raw = sessionStorage.getItem(key(id))
  return raw ? (JSON.parse(raw) as RecordDraft) : null
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64 = ''] = dataUrl.split(',')
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream'
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

/** Downscale a picked photo so it fits comfortably in sessionStorage. */
export function fileToSmallDataUrl(file: File, maxSide = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, maxSide / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      resolve(c.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}
