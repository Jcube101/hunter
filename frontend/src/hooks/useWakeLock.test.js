// useWakeLock.test.js — jsdom has no Screen Wake Lock API, so navigator.wakeLock
// is stubbed per test (same approach as useFullscreen.test.js). Each stub can be
// absent or rejecting to exercise the best-effort fallback.

import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useWakeLock } from './useWakeLock.js'
import { installVisibilityStub } from '../test/deviceStubs.js'

function installWakeLockStub({ rejects = false } = {}) {
  const sentinels = []
  const request = vi.fn(() => {
    if (rejects) return Promise.reject(new Error('NotAllowedError'))
    const listeners = new Set()
    const s = {
      released: false,
      release: vi.fn(() => {
        s.released = true
        listeners.forEach((cb) => cb())
        return Promise.resolve()
      }),
      addEventListener: (type, cb) => type === 'release' && listeners.add(cb),
    }
    sentinels.push(s)
    return Promise.resolve(s)
  })
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
  return { request, sentinels }
}

afterEach(() => {
  delete navigator.wakeLock
  Object.defineProperty(document, 'hidden', { value: false, configurable: true })
  vi.restoreAllMocks()
})

describe('useWakeLock', () => {
  it('requests a screen wake lock while active and releases it when deactivated', async () => {
    const { request, sentinels } = installWakeLockStub()
    const { rerender } = renderHook(({ active }) => useWakeLock(active), {
      initialProps: { active: true },
    })
    await act(async () => {})
    expect(request).toHaveBeenCalledWith('screen')
    expect(sentinels[0].released).toBe(false)

    rerender({ active: false })
    expect(sentinels[0].release).toHaveBeenCalled()
  })

  it('does nothing while inactive', async () => {
    const { request } = installWakeLockStub()
    renderHook(() => useWakeLock(false))
    await act(async () => {})
    expect(request).not.toHaveBeenCalled()
  })

  it('releases the lock on unmount', async () => {
    const { sentinels } = installWakeLockStub()
    const { unmount } = renderHook(() => useWakeLock(true))
    await act(async () => {})
    unmount()
    expect(sentinels[0].release).toHaveBeenCalled()
  })

  it('gives back a lock that resolves after the hook already deactivated', async () => {
    const { sentinels } = installWakeLockStub()
    const { unmount } = renderHook(() => useWakeLock(true))
    unmount() // request is still in flight
    await act(async () => {})
    expect(sentinels[0].release).toHaveBeenCalled()
  })

  it('re-acquires after the browser drops the lock on a hidden tab', async () => {
    const { request, sentinels } = installWakeLockStub()
    renderHook(() => useWakeLock(true))
    await act(async () => {})
    expect(request).toHaveBeenCalledTimes(1)

    // The browser releases the lock itself when the tab is hidden...
    await act(async () => {
      sentinels[0].release()
    })
    // ...so coming back to the tab must ask for a new one.
    const { setHidden } = installVisibilityStub()
    await act(async () => setHidden(false))
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('does not stack a second request on visibility change while a lock is still held', async () => {
    const { request } = installWakeLockStub()
    renderHook(() => useWakeLock(true))
    await act(async () => {})
    const { setHidden } = installVisibilityStub()
    await act(async () => setHidden(false))
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('swallows a denied request and an absent API without throwing', async () => {
    installWakeLockStub({ rejects: true })
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow()
    await act(async () => {})

    delete navigator.wakeLock
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow()
  })
})
