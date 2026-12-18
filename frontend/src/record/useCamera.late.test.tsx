import { act, render } from '@testing-library/react'
import { useEffect, useState } from 'react'
import { useCamera } from './useCamera'

/** The page starts the camera while it is still loading and only shows the <video> afterwards. */
function LatePage({ ready }: { ready: boolean }) {
  const cam = useCamera()
  useEffect(() => {
    cam.start()
  }, [cam.start])
  return ready ? <video data-testid="v" ref={cam.bindVideo} /> : <p>loading</p>
}

it('attaches a stream that arrived before the video element was on the page', async () => {
  const stream = { getTracks: () => [] }
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn().mockResolvedValue(stream) }, configurable: true })
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  let setReady: (b: boolean) => void = () => {}
  function Host() {
    const [ready, s] = useState(false)
    setReady = s
    return <LatePage ready={ready} />
  }
  const view = render(<Host />)
  await act(async () => {})
  await act(async () => setReady(true))
  expect((view.getByTestId('v') as HTMLVideoElement).srcObject).toBe(stream)
})
