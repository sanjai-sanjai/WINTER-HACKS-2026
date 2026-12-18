export type DeviceKind = 'camera' | 'microphone'
export type DeviceStatus = 'ready' | 'ask' | 'blocked' | 'missing'

/** What the setup screen shows for a device, without triggering a permission prompt. */
export async function deviceStatus(kind: DeviceKind): Promise<DeviceStatus> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    if (typeof navigator !== 'undefined' && !navigator.permissions) return 'missing'
  }
  try {
    const p = await navigator.permissions.query({ name: kind as PermissionName })
    return p.state === 'granted' ? 'ready' : p.state === 'denied' ? 'blocked' : 'ask'
  } catch {
    return 'ask'
  }
}

/** Ask for one device now (the browser shows its prompt), then release it. */
export async function requestDevice(kind: DeviceKind): Promise<DeviceStatus> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(kind === 'camera' ? { video: true } : { audio: true })
    stream.getTracks().forEach((t) => t.stop())
    return 'ready'
  } catch (e) {
    return (e as DOMException)?.name === 'NotFoundError' ? 'missing' : 'blocked'
  }
}
