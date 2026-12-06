// ScreensaverLayer.test.jsx — touch devices exit on tap; mouse devices don't
// (Esc does), and the pointer hides after an idle period.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import ScreensaverLayer from './ScreensaverLayer.jsx'
import { SCREENSAVER_CURSOR_IDLE_MS } from '../constants/boids.js'

function setTouch(points) {
  Object.defineProperty(navigator, 'maxTouchPoints', { value: points, configurable: true })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  setTouch(0)
})

describe('ScreensaverLayer — touch device', () => {
  it('exits on a tap anywhere and is exposed as a labelled button', () => {
    setTouch(5)
    const onExit = vi.fn()
    render(<ScreensaverLayer onExit={onExit} />)
    const layer = screen.getByRole('button', { name: 'Exit screensaver' })
    // A press alone must not exit: the exit belongs to the click, so the tap's
    // own click can't fall through onto the UI that reappears (LEARNINGS 4.6).
    fireEvent.pointerDown(layer)
    expect(onExit).not.toHaveBeenCalled()
    fireEvent.click(layer)
    expect(onExit).toHaveBeenCalledTimes(1)
  })
})

describe('ScreensaverLayer — mouse device', () => {
  it('does not exit on click (Esc is the way out) and is hidden from assistive tech', () => {
    setTouch(0)
    const onExit = vi.fn()
    render(<ScreensaverLayer onExit={onExit} />)
    const layer = screen.getByTestId('screensaver-layer')
    expect(layer).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    fireEvent.pointerDown(layer)
    fireEvent.click(layer)
    expect(onExit).not.toHaveBeenCalled()
  })

  it('hides the cursor after the idle period and shows it again on mouse movement', () => {
    setTouch(0)
    render(<ScreensaverLayer onExit={() => {}} />)
    const layer = screen.getByTestId('screensaver-layer')
    expect(layer.style.cursor).toBe('default')

    act(() => vi.advanceTimersByTime(SCREENSAVER_CURSOR_IDLE_MS))
    expect(layer.style.cursor).toBe('none')

    fireEvent.pointerMove(layer, { pointerType: 'mouse' })
    expect(layer.style.cursor).toBe('default')

    // The idle timer restarts from the movement, not from mount.
    act(() => vi.advanceTimersByTime(SCREENSAVER_CURSOR_IDLE_MS - 1))
    expect(layer.style.cursor).toBe('default')
    act(() => vi.advanceTimersByTime(1))
    expect(layer.style.cursor).toBe('none')
  })

  it('ignores touch/pen pointermove for cursor purposes', () => {
    setTouch(0)
    render(<ScreensaverLayer onExit={() => {}} />)
    const layer = screen.getByTestId('screensaver-layer')
    act(() => vi.advanceTimersByTime(SCREENSAVER_CURSOR_IDLE_MS))
    expect(layer.style.cursor).toBe('none')
    fireEvent.pointerMove(layer, { pointerType: 'touch' })
    expect(layer.style.cursor).toBe('none')
  })
})
