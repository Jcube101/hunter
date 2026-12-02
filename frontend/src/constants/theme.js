// theme.js — visual theme palettes for Hunter.
//
// Two themes share identical physics (see GDD.md "Themes"). Only colors,
// sprites, and particles differ. v1 ships Ocean only; Sky is v2.
//
// Structure: each theme is a self-contained palette object keyed by name in
// THEMES. Adding the Sky theme in v2 means adding one entry here and flipping
// ACTIVE_THEME — no consumer needs to change shape. Read colors via `theme`.

export const THEMES = {
  ocean: {
    name: 'Ocean',
    locked: false,
    // Solid dark navy world fill (GDD: #0a1628)
    background: '#0a1628',
    // Kite-body fish (Session 10). Colour is the only game-state signal:
    // silver when calm, teal inside FLEE_RADIUS. The glow is a halo LIGHTER
    // than the teal body; a same-teal halo was near-invisible (Session 14).
    fish: {
      calm: '#E8EDF0', // body, white/silver
      calmTail: '#C0C8D0', // tail block, calm (lighter than body)
      flee: '#00BCD4', // body, teal
      fleeTail: '#00A0B4', // tail block, fleeing (darker teal)
      glow: '#9BF6FF', // pale cyan halo; pops against navy and the teal body
    },
    // Dark shark (Session 10): one continuous outline with a teal edge + glow
    // so the dark body stays legible on navy. The red eye is the one circle.
    shark: {
      body: '#0d1f2d',
      outline: 'rgba(0, 188, 212, 0.6)',
      glow: 'rgba(0, 188, 212, 0.4)',
      eye: '#FF4444',
    },
    // Bubble burst on catch
    particle: {
      color: '#bfe9ff',
    },
    // Accent used for the predator dot on the minimap + UI highlights
    accent: '#4fd1e0',
    hud: {
      text: '#f2f6f8',
      timerLow: '#ff4d4d',
    },
    minimap: {
      background: 'rgba(8, 18, 33, 0.65)',
      border: 'rgba(255, 255, 255, 0.15)',
      fish: '#ffffff',
      predator: '#4fd1e0',
    },
  },

  // sky: { ... }  // v2 — eagle + murmuration, dusk gradient. Not shipped in v1.
}

// The theme active in v1. Sky select is locked until v2.
export const ACTIVE_THEME = 'ocean'

// Convenience: the resolved active palette. Most consumers import this directly.
export const theme = THEMES[ACTIVE_THEME]
