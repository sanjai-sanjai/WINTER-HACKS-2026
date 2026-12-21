// Runs MediaPipe's interactive segmenter off the main thread: cutting an object out takes over a second
// on a laptop, and the camera screen must never freeze for that.
import { FilesetResolver, InteractiveSegmenter } from '@mediapipe/tasks-vision'

interface InitMsg {
  type: 'init'
  wasmUrl: string
  modelUrl: string
}
interface SegmentMsg {
  type: 'segment'
  id: number
  bitmap: ImageBitmap
  strokes: { x: number; y: number }[][]
}

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<InitMsg | SegmentMsg>) => void) | null
  postMessage(message: unknown, transfer?: Transferable[]): void
}

let segmenter: InteractiveSegmenter | null = null
const POSITIVE = 1 // BrushMode.POSITIVE: the enum is in the typings but not exported at runtime

scope.onmessage = async (e) => {
  const msg = e.data
  if (msg.type === 'init') {
    try {
      const fileset = await FilesetResolver.forVisionTasks(msg.wasmUrl, true)
      const make = (delegate: 'GPU' | 'CPU') =>
        InteractiveSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: msg.modelUrl, delegate },
          canvas: new OffscreenCanvas(1, 1),
        })
      segmenter = await make('GPU').catch(() => make('CPU'))
      scope.postMessage({ type: 'ready' })
    } catch (err) {
      scope.postMessage({ type: 'error', message: String(err) })
    }
    return
  }
  const masks: { w: number; h: number; data: Float32Array }[] = []
  try {
    if (!segmenter) throw new Error('segmenter not ready')
    segmenter.setImage(msg.bitmap)
    for (const point of msg.strokes) {
      const mask = segmenter.segment([{ brushMode: POSITIVE, point, isCompleted: true }])
      try {
        masks.push({ w: mask.width, h: mask.height, data: mask.getAsFloat32Array().slice() })
      } finally {
        mask.close()
      }
    }
  } catch (err) {
    scope.postMessage({ type: 'error', message: String(err) })
  } finally {
    msg.bitmap.close()
  }
  scope.postMessage({ type: 'masks', id: msg.id, masks }, masks.map((m) => m.data.buffer))
}
