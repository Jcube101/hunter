// useWakeLock.js — hold a Screen Wake Lock while `active`, so a phone doing
// screensaver duty doesn't dim and sleep after its normal ~30 s timeout.
//
// Best effort, like useFullscreen: no navigator.wakeLock (older Safari, insecure
// context) or a denied request (e.g. battery saver) is swallowed silently — the
// screensaver still works, the screen just sleeps on the device's own schedule.
//
// The browser releases the lock on its own whenever the tab is hidden, so when
// the page becomes visible again while still `active` the lock is re-acquired.

import { useEffect } from 'react'

export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined

    let sentinel = null
    let cancelled = false

    const acquire = async () => {
      if (sentinel || cancelled) return
      try {
        const s = await navigator.wakeLock.request('screen')
        if (cancelled) {
          // Deactivated while the request was in flight — give it straight back.
          s.release().catch(() => {})
          return
        }
        sentinel = s
        s.addEventListener?.('release', () => {
          if (sentinel === s) sentinel = null
        })
      } catch {
        // Denied or unsupported for this document — ignore.
      }
    }

    const onVisibility = () => {
      if (!document.hidden) acquire()
    }

    acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      sentinel?.release().catch(() => {})
      sentinel = null
    }
  }, [active])
}
