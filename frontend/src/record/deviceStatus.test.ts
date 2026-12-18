import { deviceStatus } from './deviceStatus'

function stubPermissions(states: Record<string, PermissionState | 'throw'>) {
  Object.defineProperty(navigator, 'permissions', {
    configurable: true,
    value: {
      query: async ({ name }: { name: string }) => {
        if (states[name] === 'throw') throw new TypeError('unsupported')
        return { state: states[name] }
      },
    },
  })
}

it('maps browser permission states to what we show', async () => {
  stubPermissions({ camera: 'granted', microphone: 'denied' })
  expect(await deviceStatus('camera')).toBe('ready')
  expect(await deviceStatus('microphone')).toBe('blocked')
  stubPermissions({ camera: 'prompt', microphone: 'throw' })
  expect(await deviceStatus('camera')).toBe('ask')
  expect(await deviceStatus('microphone')).toBe('ask')
})
