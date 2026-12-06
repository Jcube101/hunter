// StartScreen.jsx — title / theme select / play. UI only, no game logic.

import { useEffect, useState } from 'react'
import { theme } from '../constants/theme.js'
import { useCompactViewport } from '../hooks/useCompactViewport.js'

const DIFFICULTIES = [
  ['easy', 'Easy'],
  ['normal', 'Normal'],
  ['hardcore', 'Hardcore'],
]

export default function StartScreen({
  onPlay,
  onLeaderboard,
  onHowToPlay,
  onOpenSettings,
  // Optional: omit to hide the screensaver button (App omits it while the
  // Leaderboard / Settings / Tutorial overlays are open).
  onScreensaver,
  audioOn,
  onToggleAudio,
  difficulty,
  onSelectDifficulty,
}) {
  const [personalBest, setPersonalBest] = useState(null)
  // Compact layout for constrained heights (landscape phones) so nothing clips
  // or scrolls. Portrait/desktop keep the normal layout unchanged.
  const isCompact = useCompactViewport()

  // Show the PB for the currently selected difficulty; updates when the player
  // switches difficulty. Each mode has its own key (hunter_pb_<difficulty>).
  useEffect(() => {
    const stored = localStorage.getItem(`hunter_pb_${difficulty}`)
    setPersonalBest(stored !== null ? parseInt(stored, 10) : null)
  }, [difficulty])

  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center px-6 text-center ${
        isCompact ? 'gap-2' : 'gap-6'
      }`}
    >
      {/* Settings — top-left, gear icon. Offset pads past the safe-area inset
          (notch/rounded-corner) on top of the normal 16px margin (B3). */}
      <button
        onClick={onOpenSettings}
        aria-label="Settings"
        className="absolute [left:calc(1rem_+_var(--safe-left))] [top:calc(1rem_+_var(--safe-top))] rounded-lg border border-slate-700 px-3 py-2 text-xl leading-none text-slate-200 transition active:scale-95"
      >
        ⚙
      </button>

      {/* Audio toggle — top-right, quick access. Shares state with the Settings
          and Pause toggles (all read/write the same source). */}
      <button
        onClick={onToggleAudio}
        aria-label={audioOn ? 'Turn sound off' : 'Turn sound on'}
        aria-pressed={audioOn}
        className="absolute [right:calc(1rem_+_var(--safe-right))] [top:calc(1rem_+_var(--safe-top))] rounded-lg border border-slate-700 px-3 py-2 text-xl leading-none text-slate-200 transition active:scale-95"
      >
        {audioOn ? '🔊' : '🔇'}
      </button>

      {/* Screensaver — bottom-left corner control. Hides every other control and
          goes fullscreen so only the attract scene is left. Inline SVG, not a
          glyph: the usual fullscreen codepoint renders inconsistently across
          Android/iOS/Linux fonts. 44px minimum target (ROADMAP O1). */}
      {onScreensaver && (
        <button
          onClick={onScreensaver}
          aria-label="Enter fullscreen screensaver"
          className="absolute [left:calc(1rem_+_var(--safe-left))] [bottom:calc(1rem_+_var(--safe-bottom))] flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-700 px-3 py-2 text-slate-200 transition active:scale-95"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
          </svg>
        </button>
      )}

      <h1
        className={`font-extrabold tracking-[0.2em] ${
          isCompact ? 'text-3xl' : 'text-6xl sm:text-7xl'
        }`}
        style={{ color: theme.accent }}
      >
        HUNTER
      </h1>

      <p className={`max-w-sm text-slate-300 ${isCompact ? 'text-sm' : 'text-base'}`}>
        Outmaneuver. Outsmart. Outscore.
      </p>

      {/* Theme selector hidden until v2 ships a second theme (Hunter v2
          roadmap). Ocean is the only theme in v1, so there is nothing to pick;
          restore this block (Ocean + Sky) when themes become selectable.
      <div className="flex items-center justify-center gap-3">
        <button
          className="rounded-lg border-2 px-5 py-2 text-sm font-semibold"
          style={{ borderColor: theme.accent, color: theme.accent }}
        >
          Ocean
        </button>
        <button
          disabled
          className="cursor-not-allowed rounded-lg border-2 border-slate-700 px-5 py-2 text-sm font-semibold text-slate-600"
        >
          Sky <span className="ml-1 text-xs opacity-70">v2</span>
        </button>
      </div>
      */}

      {/* Difficulty selector — single select, persisted in localStorage */}
      <div className="flex flex-col items-center gap-1.5">
        <span className="text-xs uppercase tracking-widest text-slate-500">Difficulty</span>
        <div className="flex items-center gap-2">
          {DIFFICULTIES.map(([value, label]) => {
            const selected = difficulty === value
            return (
              <button
                key={value}
                onClick={() => onSelectDifficulty(value)}
                aria-pressed={selected}
                className="rounded-lg border-2 px-4 py-1.5 text-sm font-semibold transition active:scale-95"
                style={
                  selected
                    ? { borderColor: theme.accent, color: theme.accent }
                    : { borderColor: '#334155', color: '#94a3b8' }
                }
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      <div className={`flex flex-col items-center ${isCompact ? 'mt-0 gap-1.5' : 'mt-2 gap-3'}`}>
        <button
          onClick={onPlay}
          className={`rounded-xl px-12 text-lg font-bold text-slate-900 transition active:scale-95 ${
            isCompact ? 'py-2' : 'py-3'
          }`}
          style={{ backgroundColor: theme.accent }}
        >
          Play
        </button>
        <button
          onClick={onLeaderboard}
          className="rounded-xl border border-slate-600 px-8 py-2 text-sm font-semibold text-slate-200 transition active:scale-95"
        >
          Leaderboard
        </button>
        <button
          onClick={onHowToPlay}
          className="text-sm font-medium text-slate-400 underline-offset-4 transition hover:underline active:scale-95"
        >
          How to play
        </button>
      </div>

      {personalBest !== null && (
        <p className="text-sm text-slate-400">
          Personal best: <span className="font-semibold text-slate-200">{personalBest}</span>
        </p>
      )}

      {!isCompact && (
        <p className="absolute [bottom:calc(1.5rem_+_var(--safe-bottom))] text-xs text-slate-500">
          Best played in landscape
        </p>
      )}
    </div>
  )
}
