// ScreensaverLayer.jsx — the only interactive element while screensaver mode is
// on (App hides every other start-screen control). UI only, no game logic.
//
// It's a transparent full-viewport layer above the attract canvas (which is
// pointer-events-none and so can't catch input itself) with two jobs:
//   - Touch devices: tap anywhere to exit. A phone has no Esc key, and on an
//     iPhone there's no Fullscreen API either, so this is the only way out.
//     Exits on CLICK, not pointerdown. React swaps the start-screen UI back in
//     synchronously, and a tap's click is hit-tested AFTER the finger lifts, so
//     exiting on pointerdown lets that click land on whatever control just
//     reappeared under the finger (Play started a round; the screensaver
//     button re-entered the mode). Exiting in the click handler means the
//     layer consumes the tap's own click. LEARNINGS.md 4.6.
//   - Mouse devices: hide the pointer after SCREENSAVER_CURSOR_IDLE_MS of no
//     movement; any movement shows it again. Clicking does NOT exit on desktop
//     (Esc does, handled by the browser/App), so a stray click can't end it.

import { useCallback, useEffect, useRef, useState } from 'react'
import { isTouchDevice } from '../utils/platform.js'
import { SCREENSAVER_CURSOR_IDLE_MS } from '../constants/boids.js'

export default function ScreensaverLayer({ onExit }) {
  const [cursorHidden, setCursorHidden] = useState(false)
  const timerRef = useRef(null)
  const touch = isTouchDevice()

  // Idle timer: armed on mount and re-armed on every mouse move.
  const armIdleTimer = useCallback(() => {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCursorHidden(true), SCREENSAVER_CURSOR_IDLE_MS)
  }, [])
  useEffect(() => {
    armIdleTimer()
    return () => clearTimeout(timerRef.current)
  }, [armIdleTimer])

  const onPointerMove = (e) => {
    // Touch/pen drags also fire pointermove; only a mouse has a cursor to hide.
    if (e.pointerType && e.pointerType !== 'mouse') return
    setCursorHidden(false)
    armIdleTimer()
  }

  return (
    <div
      data-testid="screensaver-layer"
      className="absolute inset-0 z-10"
      style={{ cursor: cursorHidden ? 'none' : 'default' }}
      onPointerMove={onPointerMove}
      onClick={touch ? onExit : undefined}
      {...(touch ? { role: 'button', 'aria-label': 'Exit screensaver' } : { 'aria-hidden': true })}
    />
  )
}
