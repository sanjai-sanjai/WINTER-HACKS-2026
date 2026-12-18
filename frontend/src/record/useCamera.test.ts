import { act, renderHook } from '@testing-library/react'
import { useCamera } from './useCamera'

describe('useCamera', () => {
  const original = navigator.mediaDevices
  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: original, configurable: true })
  })

  it("sets error 'denied' when getUserMedia rejects NotAllowedError", async () => {
    const err = Object.assign(new Error('nope'), { name: 'NotAllowedError' })
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: vi.fn().mockRejectedValue(err) },
      configurable: true,
    })
    const { result } = renderHook(() => useCamera())
    await act(() => result.current.start())
    expect(result.current.error).toBe('denied')
    expect(result.current.stream).toBeNull()
  })

  it("sets 'unsupported' when navigator.mediaDevices is undefined", async () => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
    const { result } = renderHook(() => useCamera())
    await act(() => result.current.start())
    expect(result.current.error).toBe('unsupported')
  })

  it('requests rear camera with audio', async () => {
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [] })
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
    const { result } = renderHook(() => useCamera())
    await act(() => result.current.start())
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({ audio: expect.anything(), video: expect.objectContaining({ facingMode: 'environment' }) }),
    )
    expect(result.current.error).toBeNull()
  })

  it('flips between rear and front cameras, stopping the old stream', async () => {
    const stopTrack = vi.fn()
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] })
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
    const { result } = renderHook(() => useCamera())
    await act(() => result.current.start())
    await act(() => result.current.flip())
    expect(stopTrack).toHaveBeenCalled()
    expect(getUserMedia).toHaveBeenLastCalledWith(expect.objectContaining({ video: expect.objectContaining({ facingMode: 'user' }) }))
    expect(result.current.facing).toBe('user')
  })
})
