// App.test.jsx — Session 22 Bug 1 regression: endGame() must use the
// difficulty actually played, not whatever `difficulty` was on App's FIRST
// render.
//
// Root cause: onFrameUpdate is a useCallback whose only deps (movePredator,
// tickBoids) never change identity for the component's lifetime, so it is
// memoized exactly once — meaning the endGame() it calls is permanently the
// closure captured on the FIRST render, including that render's `difficulty`
// value. startGame() (invoked directly from onClick handlers, not through
// onFrameUpdate) correctly tracks live difficulty via its own deps, which is
// why gameplay tuning was always correct while the PB key/value silently
// wasn't — exactly the kind of boundary Session 18/19's tests never
// exercised (they call isNewPersonalBest() and App's tuning helpers
// directly, with correct inputs already assumed).
//
// This is deliberately an App-level test, not another pure-function test —
// the bug lives in the wiring between App's closures, not in any function
// this suite could unit-test in isolation.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import App from './App.jsx'
import { MAX_DEVICE_PIXEL_RATIO } from './constants/boids.js'
import { installOrientationStub } from './test/deviceStubs.js'

function makeFakeCtx() {
  return new Proxy(
    {},
    {
      get(target, prop) {
        if (prop in target) return target[prop]
        return vi.fn()
      },
      set(target, prop, value) {
        target[prop] = value
        return true
      },
    },
  )
}

function installRafSpy() {
  let id = 0
  const callbacks = new Map()
  const raf = vi.fn((cb) => {
    const i = ++id
    callbacks.set(i, cb)
    return i
  })
  const caf = vi.fn((i) => callbacks.delete(i))
  vi.stubGlobal('requestAnimationFrame', raf)
  vi.stubGlobal('cancelAnimationFrame', caf)
  return {
    raf,
    caf,
    fire(now) {
      const ids = [...callbacks.keys()]
      if (ids.length === 0) return
      const lastId = ids[ids.length - 1]
      const cb = callbacks.get(lastId)
      callbacks.delete(lastId)
      cb(now)
    },
  }
}

function installFakeAudio() {
  class FakeAudio {
    constructor(src) {
      this.src = src
      this.loop = false
      this.volume = 1
      this.paused = true
      this.currentTime = 0
      this.play = vi.fn(() => {
        this.paused = false
        return Promise.resolve()
      })
      this.pause = vi.fn(() => {
        this.paused = true
      })
    }
  }
  vi.stubGlobal('Audio', FakeAudio)
}

let rafSpy

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('hunter_tutorial_seen', 'true') // skip the first-play overlay
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(makeFakeCtx())
  installFakeAudio()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve([]) }))
  rafSpy = installRafSpy()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
})

// Ends the currently-playing round deterministically: force the clock past
// zero and fire one frame, rather than relying on real elapsed time.
async function forceRoundEnd(score) {
  await waitFor(() => expect(window.__hunter.stateRef.current).toBe('playing'))
  window.__hunter.scoreRef.current = score
  window.__hunter.timeLeftRef.current = -1
  act(() => rafSpy.fire(1000))
  await waitFor(() => expect(window.__hunter.stateRef.current).toBe('end'))
}

describe('App — endGame() difficulty (Session 22 Bug 1)', () => {
  it('uses the difficulty actually played, not the one active on the first render', async () => {
    // Mirrors the reported device scenario exactly: an Easy PB already
    // exists, difficulty was 'easy' on mount (App's first render — this is
    // the value the old code would have frozen forever), then the player
    // switches to Hardcore WITHOUT ever starting an Easy round first.
    localStorage.setItem('hunter_difficulty', 'easy')
    localStorage.setItem('hunter_pb_easy', '52')

    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Hardcore' }))
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await forceRoundEnd(5)

    // The Hardcore PB slot gets this round's score (a new PB — Hardcore
    // defaults to 0) and nothing touches the Easy slot.
    expect(localStorage.getItem('hunter_pb_hardcore')).toBe('5')
    expect(localStorage.getItem('hunter_pb_easy')).toBe('52')

    // The displayed "Personal best" reflects Hardcore's own PB (5), not the
    // stale Easy value (52) — this is the exact symptom reported on-device.
    // Anchored to exclude the separate "New personal best! 🎉" flourish line.
    const pbLine = await screen.findByText(/^personal best:/i)
    expect(pbLine.textContent).toContain('5')
    expect(pbLine.textContent).not.toContain('52')
  })

  it('continues to track the LIVE difficulty across multiple rounds, not just the second-ever selection', async () => {
    localStorage.setItem('hunter_pb_hardcore', '10')
    render(<App />)

    // Round 1: Hardcore, score 20 -> new Hardcore PB.
    fireEvent.click(screen.getByRole('button', { name: 'Hardcore' }))
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await forceRoundEnd(20)
    expect(localStorage.getItem('hunter_pb_hardcore')).toBe('20')

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    await waitFor(() => expect(window.__hunter.stateRef.current).toBe('start'))

    // Round 2: switch to Normal, score 8 -> new Normal PB (default 0), and
    // Hardcore's slot from round 1 must stay untouched.
    fireEvent.click(screen.getByRole('button', { name: 'Normal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await forceRoundEnd(8)
    expect(localStorage.getItem('hunter_pb_normal')).toBe('8')
    expect(localStorage.getItem('hunter_pb_hardcore')).toBe('20')
  })
})

// ROADMAP.md O21/A2: the only mobile pause path used to be fullscreen-exit,
// which depends on the back/app-switch gesture firing `fullscreenchange` — not
// guaranteed in a standalone PWA session. visibilitychange is a second,
// independent pause path that fires regardless of fullscreen semantics.
describe('App — visibilitychange pauses an in-progress round (O21/A2)', () => {
  function setHidden(hidden) {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }

  afterEach(() => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
  })

  it('pauses the round when the document is hidden mid-play, without needing fullscreenchange', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await waitFor(() => expect(window.__hunter.stateRef.current).toBe('playing'))

    const cafCallsBefore = rafSpy.caf.mock.calls.length
    act(() => setHidden(true))

    expect(window.__hunter.stateRef.current).toBe('paused')
    // The loop must actually stop, not just flip the screen state.
    expect(rafSpy.caf.mock.calls.length).toBeGreaterThan(cafCallsBefore)
  })

  it('does nothing when hidden while not playing (e.g. on the start screen)', () => {
    render(<App />)
    expect(window.__hunter.stateRef.current).toBe('start')
    act(() => setHidden(true))
    expect(window.__hunter.stateRef.current).toBe('start')
  })

  it('a hidden round never reaches a giant dtSeconds frame on return (A2 backstop holds end-to-end)', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await waitFor(() => expect(window.__hunter.stateRef.current).toBe('playing'))
    const timeBeforeHide = window.__hunter.timeLeftRef.current

    act(() => setHidden(true))
    expect(window.__hunter.stateRef.current).toBe('paused')

    // Simulate a long real-world gap while hidden, then return and resume.
    act(() => setHidden(false))
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    await waitFor(() => expect(window.__hunter.stateRef.current).toBe('playing'))
    act(() => rafSpy.fire(1000 + 30000)) // a huge stamp gap, as if 30s passed while hidden

    // The clock lost at most the defensive dtSeconds clamp's worth of time,
    // not the full simulated 30s gap — because the round was paused (and the
    // loop's own lastRef reset by start()) rather than charged wall-clock.
    expect(timeBeforeHide - window.__hunter.timeLeftRef.current).toBeLessThan(1)
  })
})

// ROADMAP.md O8 — the canvas backing store must not exceed
// MAX_DEVICE_PIXEL_RATIO regardless of the device's real devicePixelRatio.
// jsdom has no layout engine (canvas.offsetWidth is always 0), which is
// exactly why sizeCanvas() falls back to window.innerWidth/innerHeight —
// that fallback is what makes the backing-store size deterministic and
// assertable here.
describe('App — canvas backing store clamps devicePixelRatio (O8)', () => {
  function setDPR(value) {
    Object.defineProperty(window, 'devicePixelRatio', { value, configurable: true })
  }

  function mainCanvas() {
    // The only canvas with this exact class combination is the always-mounted
    // main game canvas (App.jsx) — AttractBackground and Minimap use their own,
    // distinct classes.
    return [...document.querySelectorAll('canvas')].find(
      (c) => c.className.includes('inset-0') && c.className.includes('h-full') && c.className.includes('w-full'),
    )
  }

  afterEach(() => {
    setDPR(1)
  })

  it('clamps a high real DPR (2.75, matching the S23 FE) down to MAX_DEVICE_PIXEL_RATIO', async () => {
    setDPR(2.75)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await waitFor(() => expect(window.__hunter.stateRef.current).toBe('playing'))

    const canvas = mainCanvas()
    const expectedWidth = Math.round(window.innerWidth * MAX_DEVICE_PIXEL_RATIO)
    const expectedHeight = Math.round(window.innerHeight * MAX_DEVICE_PIXEL_RATIO)
    expect(canvas.width).toBe(expectedWidth)
    expect(canvas.height).toBe(expectedHeight)
    // Sanity: this is actually a reduction from the unclamped value, not a
    // no-op — otherwise this test would pass even if the clamp were removed.
    expect(canvas.width).toBeLessThan(Math.round(window.innerWidth * 2.75))
  })

  it('does not alter a DPR already at or under the cap (1.5)', async () => {
    setDPR(1.5)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await waitFor(() => expect(window.__hunter.stateRef.current).toBe('playing'))

    const canvas = mainCanvas()
    expect(canvas.width).toBe(Math.round(window.innerWidth * 1.5))
    expect(canvas.height).toBe(Math.round(window.innerHeight * 1.5))
  })
})

// Screensaver mode: the start screen with every control hidden, fullscreen where
// available. Esc / the fullscreen-exit event / a tap (touch) all lead back out.
describe('App — screensaver mode', () => {
  const ENTER = 'Enter fullscreen screensaver'
  let requestFullscreen
  let lock

  function setTouch(points) {
    Object.defineProperty(navigator, 'maxTouchPoints', { value: points, configurable: true })
  }
  function setFullscreenElement(el) {
    Object.defineProperty(document, 'fullscreenElement', { value: el, configurable: true })
  }
  // The attract scene's canvas: aria-hidden, unlike the main game canvas.
  const attractCanvas = () => document.querySelector('canvas[aria-hidden="true"]')

  beforeEach(() => {
    requestFullscreen = vi.fn().mockResolvedValue(undefined)
    document.documentElement.requestFullscreen = requestFullscreen
    ;({ lock } = installOrientationStub())
  })

  afterEach(() => {
    delete document.documentElement.requestFullscreen
    delete document.exitFullscreen
    delete window.screen.orientation
    delete navigator.wakeLock
    setFullscreenElement(null)
    setTouch(0)
  })

  it('hides every control, goes fullscreen, and does not lock landscape', async () => {
    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))

    // Nothing interactive is left on a mouse device: no Play, Leaderboard,
    // difficulty chips, gear, audio, or the screensaver button itself.
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryByText('HUNTER')).not.toBeInTheDocument()

    expect(requestFullscreen).toHaveBeenCalledTimes(1)
    // Flush enter()'s continuation: the lock call (if any) happens AFTER the
    // awaited requestFullscreen, so asserting before this would pass vacuously.
    await act(async () => {})
    expect(lock).not.toHaveBeenCalled()
  })

  it('keeps the attract scene mounted (same canvas node) so nothing reseeds', () => {
    render(<App />)
    const before = attractCanvas()
    expect(before).not.toBeNull()
    fireEvent.click(screen.getByLabelText(ENTER))
    expect(attractCanvas()).toBe(before)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(attractCanvas()).toBe(before)
  })

  it('exits on Escape (windowed fallback) and restores the start screen', () => {
    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
    expect(screen.getByLabelText(ENTER)).toBeInTheDocument()
  })

  it('ignores other keys', () => {
    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))
    fireEvent.keyDown(window, { key: 'a' })
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument()
  })

  it('exits when real fullscreen ends (browser-handled Esc, Android back gesture)', () => {
    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))
    setFullscreenElement(document.documentElement)
    act(() => document.dispatchEvent(new Event('fullscreenchange')))
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument() // entering doesn't exit

    setFullscreenElement(null)
    act(() => document.dispatchEvent(new Event('fullscreenchange')))
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('still hides the UI when fullscreen is refused, and Esc is still the way out', async () => {
    requestFullscreen.mockRejectedValue(new Error('denied'))
    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))
    await act(async () => {})
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('works where the Fullscreen API is absent entirely (iPhone Safari): tap exits', async () => {
    delete document.documentElement.requestFullscreen
    setTouch(5)
    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))
    await act(async () => {})
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Exit screensaver' }))
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('leaves real fullscreen when exiting via Escape/tap', () => {
    const exitFullscreen = vi.fn().mockResolvedValue(undefined)
    document.exitFullscreen = exitFullscreen
    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))
    setFullscreenElement(document.documentElement)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(exitFullscreen).toHaveBeenCalled()
  })

  it('is not offered while the Leaderboard, Settings or Tutorial overlay is open', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Leaderboard' }))
    expect(screen.queryByLabelText(ENTER)).not.toBeInTheDocument()
  })

  it('is not offered over the first-play tutorial', () => {
    localStorage.removeItem('hunter_tutorial_seen')
    render(<App />)
    expect(screen.queryByLabelText(ENTER)).not.toBeInTheDocument()
  })

  it('holds a screen wake lock only while active, on touch devices', async () => {
    setTouch(5)
    const release = vi.fn().mockResolvedValue(undefined)
    const request = vi.fn().mockResolvedValue({ release, addEventListener: () => {} })
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })

    render(<App />)
    await act(async () => {})
    expect(request).not.toHaveBeenCalled()

    fireEvent.click(screen.getByLabelText(ENTER))
    await act(async () => {})
    expect(request).toHaveBeenCalledWith('screen')

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(release).toHaveBeenCalled()
  })

  // Approved for phones sleeping mid-screensaver; on desktop it would hold the
  // monitor on and suppress the OS idle lock indefinitely.
  it('does not hold a wake lock on a non-touch (desktop) device', async () => {
    setTouch(0)
    const request = vi.fn().mockResolvedValue({ release: vi.fn(), addEventListener: () => {} })
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })

    render(<App />)
    fireEvent.click(screen.getByLabelText(ENTER))
    await act(async () => {})
    expect(request).not.toHaveBeenCalled()
  })

  it('does not hide the start screen just because a round ended in fullscreen (flag is explicit)', async () => {
    // Regression guard for the derive-from-fullscreenElement design: returning
    // to the menu while the document is still fullscreen must show the UI.
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    // Play put the document into real fullscreen, and the hook saw the event.
    setFullscreenElement(document.documentElement)
    act(() => document.dispatchEvent(new Event('fullscreenchange')))
    await forceRoundEnd(1)
    // Menu -> start screen while fullscreen is still on (exit() is un-awaited).
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    await waitFor(() => expect(window.__hunter.stateRef.current).toBe('start'))
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })
})
