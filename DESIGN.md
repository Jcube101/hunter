---
version: alpha
name: Hunter / Ocean
description: >-
  Visual identity for Hunter, a Boids predator game. A dark, near-empty
  underwater canvas where the flocking simulation is the hero, with a thin
  layer of React UI floating above it. Ocean is the only v1 theme; Sky (v2)
  will reuse every rule here and swap only the palette and sprites.
colors:
  # UI
  primary: "#4fd1e0"
  on-primary: "#0f172a"
  background: "#0a1628"
  on-background: "#f1f5f9"
  surface: "#0f172a"
  surface-raised: "rgba(30, 41, 59, 0.5)"
  surface-subtle: "rgba(30, 41, 59, 0.4)"
  text-primary: "#f1f5f9"
  text-secondary: "#e2e8f0"
  text-body: "#cbd5e1"
  text-muted: "#94a3b8"
  text-faint: "#64748b"
  border: "#334155"
  border-strong: "#475569"
  scrim: "rgba(2, 6, 23, 0.7)"
  scrim-strong: "rgba(2, 6, 23, 0.8)"
  toast: "rgba(15, 23, 42, 0.9)"
  success: "#34d399"
  error: "#fb7185"
  hud-text: "#f2f6f8"
  timer-low: "#ff4d4d"
  # Canvas: sprites, particles, minimap
  game:
    fish-calm: "#E8EDF0"
    fish-calm-tail: "#C0C8D0"
    fish-flee: "#00BCD4"
    fish-flee-tail: "#00A0B4"
    fish-glow: "#9BF6FF"
    shark-body: "#0d1f2d"
    shark-outline: "rgba(0, 188, 212, 0.6)"
    shark-glow: "rgba(0, 188, 212, 0.4)"
    shark-eye: "#FF4444"
    particle: "#bfe9ff"
    minimap-bg: "rgba(8, 18, 33, 0.65)"
    minimap-border: "rgba(255, 255, 255, 0.15)"
    minimap-fish: "#ffffff"
    minimap-predator: "#4fd1e0"
typography:
  display:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 3.75rem
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.2em
  display-compact:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 1.875rem
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: 0.2em
  headline-lg:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 2.25rem
    fontWeight: 700
    lineHeight: 1.111
  headline-md:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.333
  hud-numeric:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 1.875rem
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: '"tnum"'
  body-md:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4286
  label-caps:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.333
    letterSpacing: 0.1em
  button-lg:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 1.125rem
    fontWeight: 700
    lineHeight: 1.556
  button-md:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.4286
  rank-mono:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4286
rounded:
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  2xl: 1rem
  full: 9999px
spacing:
  unit: 4px
  edge-inset: 1rem
  hud-inset-x: 1.25rem
  hud-inset-y: 1rem
  minimap-inset: 0.75rem
  screen-padding-x: 1.5rem
  stack-gap: 1.5rem
  stack-gap-end: 1.25rem
  stack-gap-compact: 0.5rem
  cluster-gap: 0.5rem
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-lg}"
    rounded: "{rounded.xl}"
    padding: 0.75rem 3rem
  button-primary-compact:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-lg}"
    rounded: "{rounded.xl}"
    padding: 0.5rem 3rem
  button-secondary:
    textColor: "{colors.text-secondary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.xl}"
    padding: 0.5rem 2rem
  corner-control:
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.lg}"
    padding: 0.5rem 0.75rem
  difficulty-chip:
    textColor: "{colors.text-muted}"
    typography: "{typography.button-md}"
    rounded: "{rounded.lg}"
    padding: 0.375rem 1rem
  difficulty-chip-selected:
    textColor: "{colors.primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.lg}"
    padding: 0.375rem 1rem
  leaderboard-tab:
    textColor: "{colors.text-faint}"
    typography: "{typography.button-md}"
    rounded: "{rounded.lg}"
    padding: 0.375rem 1rem
  leaderboard-tab-active:
    textColor: "{colors.primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.lg}"
    padding: 0.375rem 1rem
  body-copy:
    textColor: "{colors.text-body}"
    typography: "{typography.body-md}"
  section-label:
    textColor: "{colors.text-faint}"
    typography: "{typography.label-caps}"
  status-success:
    textColor: "{colors.success}"
    typography: "{typography.body-sm}"
  status-error:
    textColor: "{colors.error}"
    typography: "{typography.body-sm}"
  tutorial-dot:
    backgroundColor: "{colors.border}"
    rounded: "{rounded.full}"
    size: 0.5rem
  tutorial-dot-active:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 0.5rem
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 0.5rem
    width: 14rem
  leaderboard-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.2xl}"
    padding: 1.75rem 2rem
  leaderboard-row:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 0.375rem 0.75rem
    width: 16rem
  platform-toggle-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.md}"
    padding: 0.25rem 1rem
  settings-row:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.xl}"
    padding: 0.75rem 1rem
    width: 18rem
  toggle-switch-on:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
    width: 2.75rem
    height: 1.5rem
  toggle-switch-off:
    backgroundColor: "{colors.border-strong}"
    rounded: "{rounded.full}"
    width: 2.75rem
    height: 1.5rem
  rotation-toast:
    backgroundColor: "{colors.toast}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: 0.625rem 1.25rem
  hud-score:
    textColor: "{colors.hud-text}"
    typography: "{typography.hud-numeric}"
  hud-timer-low:
    textColor: "{colors.timer-low}"
    typography: "{typography.hud-numeric}"
  pause-scrim:
    backgroundColor: "{colors.scrim}"
  modal-scrim:
    backgroundColor: "{colors.scrim-strong}"
  minimap:
    backgroundColor: "{colors.game.minimap-bg}"
    rounded: "{rounded.md}"
  minimap-border:
    backgroundColor: "{colors.game.minimap-border}"
    size: 1px
  minimap-fish-dot:
    backgroundColor: "{colors.game.minimap-fish}"
    size: 2px
  minimap-predator-dot:
    backgroundColor: "{colors.game.minimap-predator}"
    rounded: "{rounded.full}"
    size: 6px
  sprite-fish-calm:
    backgroundColor: "{colors.game.fish-calm}"
    width: 17px
    height: 8px
  sprite-fish-calm-tail:
    backgroundColor: "{colors.game.fish-calm-tail}"
    width: 4px
    height: 5px
  sprite-fish-fleeing:
    backgroundColor: "{colors.game.fish-flee}"
    width: 17px
    height: 8px
  sprite-fish-fleeing-tail:
    backgroundColor: "{colors.game.fish-flee-tail}"
    width: 4px
    height: 5px
  sprite-fish-fleeing-glow:
    backgroundColor: "{colors.game.fish-glow}"
    size: 14px
  sprite-shark:
    backgroundColor: "{colors.game.shark-body}"
    width: 56px
    height: 20px
  sprite-shark-outline:
    backgroundColor: "{colors.game.shark-outline}"
    size: 1.5px
  sprite-shark-glow:
    backgroundColor: "{colors.game.shark-glow}"
    size: 12px
  sprite-shark-eye:
    backgroundColor: "{colors.game.shark-eye}"
    rounded: "{rounded.full}"
    size: 3.6px
  catch-particle:
    backgroundColor: "{colors.game.particle}"
    rounded: "{rounded.full}"
    size: 7px
---

# DESIGN.md — Hunter

> The visual and interaction design system: palette, type, layout rules,
> sprites, motion, copy voice, and UI components. Format follows
> [google-labs-code/design.md](https://github.com/google-labs-code/design.md)
> (YAML tokens above, rationale below).
> Game rules and tuning live in GDD.md; code contracts in SPEC.md.
> Read this before touching anything a player sees.

## Overview

Hunter should feel like **looking down into dark water at something alive**.
The Boids school is the hero and the opponent. Everything else stays quiet so
the emergent motion reads clearly. Three principles follow from that:

- **The canvas is the product; the UI is a thin shell.** During play the only
  chrome is a score, a timer, and a minimap. Menus are centered stacks over
  the same navy, so leaving gameplay never feels like changing apps.
- **Color carries game state.** Calm prey are near-white. Prey that sense the
  predator turn teal and glow. A player learns the flee radius by watching
  color spread through the school, not from a tutorial overlay.
- **Landscape phone first.** The reference viewport is a Samsung S23 FE in
  landscape: **851 × 393 CSS px at DPR ≈ 2.75**. Every screen must keep its
  primary action reachable at that height. Desktop is the easy case.

There are two rendering worlds, and they are styled differently:

| | Canvas (game, attract mode, tutorial art) | React UI (screens, HUD, overlays) |
|---|---|---|
| Styled with | Raw Canvas 2D calls in `game/renderer.js`, `game/particles.js` | Tailwind CSS 4 utility classes + inline `theme.accent` |
| Units | CSS-pixel world space; DPR applied to the backing store only | rem (Tailwind scale) |
| Color source | `theme.fish`, `theme.shark`, `theme.background`, `theme.particle`, `theme.minimap` | Tailwind `slate-*` + `theme.accent` / `theme.hud` |

## Colors

Ocean is a two-tone scheme: **navy + teal**, with white for calm prey and one
red accent (the shark's eye) as the only warm color on screen.

- **Background `#0a1628`.** The world fill, the `html/body` background, the
  PWA `theme_color` and `background_color`, and the `<meta name="theme-color">`.
  All four must match, or the status bar and splash screen visibly mismatch.
- **Primary (UI accent) `#4fd1e0`.** The title, primary buttons, selected
  states, scores, the minimap's predator dot. It's a lighter, softer teal
  than the in-game flee teal so UI reads as UI, not as a fish.
- **Game teal `#00BCD4`.** Reserved for the canvas: fleeing fish bodies and
  the shark's outline and glow. Don't use it for UI.
- **Fleeing glow `#9BF6FF`.** Deliberately *lighter* than the teal body. A
  same-teal halo around a teal fish was invisible in motion (see
  LEARNINGS.md, "The glow toggle that did nothing").
- **Shark `#0d1f2d`** body, darker than the water, made legible by a 60%
  teal outline and a soft teal glow. Menacing at any screen brightness.
- **Text** runs down Tailwind's slate scale: `slate-100` headings,
  `slate-200` button labels, `slate-300` body, `slate-400` secondary,
  `slate-500` labels. Borders are `slate-700` (controls) and `slate-600`
  (secondary buttons, inputs).
- **Status**: `emerald-400` for "Added to leaderboard!", `rose-400` for
  errors, `#ff4d4d` for the timer under 10 seconds.

Slate hex values are Tailwind v3's; Tailwind v4 renders the same classes as
near-identical `oklch()` values. Inline styles in components use the hex
form (`#334155`, `#94a3b8`, `#64748b`, `#475569`, `#0f172a`).

**Sky theme (v2, not built):** dusk gradient `#1a1a2e → #e8956d`, V-shaped
birds, brown eagle, feather particles, faint clouds. Same physics, same
layout, same components. Only the palette and sprites swap.

## Typography

A single **system font stack** (`system-ui, -apple-system, "Segoe UI",
Roboto, sans-serif`), set once in `index.css`. No web fonts: nothing to
download, nothing to cache, and no layout shift on a cold PWA launch.

- **Display** is extrabold with wide tracking (`0.2em`). It's used only for
  the `HUNTER` wordmark and the Settings title. Normal size is `text-6xl`
  (`text-7xl` at `sm:` on desktop); compact size is `text-3xl`.
- **Headlines** are bold: "You caught N" (`text-4xl`), "PAUSED" (`text-4xl`
  with even wider `0.3em` tracking), and the leaderboard title (`text-2xl`).
- **HUD numerals** use `tabular-nums` so the score and the `0:59 → 0:58`
  timer don't jitter horizontally as digits change.
- **Labels** ("DIFFICULTY", "TOP SCORES", the HUD mode label) are `text-xs`,
  uppercase, widely tracked, `slate-500`. This is decoration-weight type;
  don't put information a player needs only in a label (ROADMAP O23).
- **Leaderboard ranks** are monospace so the 1–10 column aligns.

## Layout

### The landscape-phone budget

Design for **393 px of height**. A content stack that is fine on desktop
will be clipped on a phone. The overlay screens are `absolute inset-0` and
the root is `overflow: hidden` (the canvas needs it), so overflowing content
disappears instead of scrolling. With `justify-center`, it's cut evenly from
the top and bottom, which lands right on the bottom action row.

### Compact mode (`useCompactViewport()`)

One shared hook, `hooks/useCompactViewport.js`, returns `isCompact` when
`window.innerHeight < 500`, re-evaluated on `resize` and `orientationchange`.
All six screens use it: Start, End, Tutorial, Leaderboard overlay, Settings,
and Pause. The hook supplies only the boolean; each screen owns its own
reductions:

| Screen | Compact variant |
|---|---|
| Start | Title `text-6xl → text-3xl`, gaps `gap-6 → gap-2`, smaller Play padding, "Best played in landscape" hidden. Fits with no scroll fallback. |
| End | Heading `text-4xl → text-2xl`. Top-scores preview **5 → 3 rows**. Name input and Submit **side by side** instead of stacked. Play Again / Menu / Full Leaderboard on **one row** instead of two. Worst case (qualifying + new PB) went from ≈616 px to ≈328 px. |
| Tutorial | Illustration display size × 0.7 (CSS only; the canvas still draws at full resolution), smaller title/body, tighter gaps. Tallest slide (2): ≈410 → ≈273 px. |
| Leaderboard | `gap-4 px-8 py-7 → gap-2 px-5 py-4`, smaller tabs and title. |
| Settings, Pause | Light heading/gap reductions. Both already fit (≈224 px and ≈172 px); wired in for consistency. |

Compact mode is a **design variant, not just tighter spacing**. On a wide,
short screen, reflow horizontally (the End screen's one-row actions) rather
than only shrinking.

**Never scale type up with Tailwind's width-based `sm:` on these screens
unless it's gated behind `!isCompact`.** A landscape phone is 851 px wide, so
it matches `sm:` (≥640 px) and gets the *larger* type, which is exactly the
wrong direction.

### Scroll fallback (safety net, not the fit strategy)

End, Tutorial, Settings, and Pause wrap their content as:

```html
<div class="absolute inset-0 overflow-y-auto overscroll-contain">   <!-- scroll container -->
  <div class="flex min-h-full flex-col items-center justify-center"> <!-- centers when it fits -->
```

Content that fits is centered; content that doesn't scrolls instead of being
silently clipped. `overscroll-contain` stops the drag from reaching Chrome's
pull-to-refresh. Compact mode is what makes this unnecessary in practice.

**The Leaderboard overlay is different on purpose.** A 10-row board can't
be shrunk to fit, so the card caps at `max-h-[90dvh]` and **only the ranked
list scrolls**. The title, difficulty tabs, platform toggle, and Close button
stay pinned outside that region. Don't move the scroll container back onto
the whole card, or Close clips again at a full board.

### Safe areas

`index.html` sets `viewport-fit=cover`, which extends the page under the
camera cutout, rounded corners, and gesture bar. `index.css` pays that back
with four custom properties, which are `0px` on devices without insets:

```css
--safe-top / --safe-bottom / --safe-left / --safe-right: env(safe-area-inset-*, 0px)
```

Every **corner-anchored control** offsets by its normal margin *plus* the
inset, with a Tailwind arbitrary property:
`[top:calc(1rem_+_var(--safe-top))]`, never a plain `top-4`. This applies to the
Start screen's gear, audio, and screensaver buttons and its landscape hint,
Tutorial Skip, Settings ✕, the Pause audio toggle, the Minimap, and the
RotationToast.
Centered content doesn't need it.

### Gameplay layout

```text
┌──────────────────────────────────────────────┐
│ 12            (score, top-left)        0:42  │  ← HUD, pointer-events: none
│ NORMAL        (mode label)           (timer) │
│                                              │
│                 world canvas                 │
│                                              │
│  ◌ joystick zone                   ┌──────┐  │
│  (invisible, bottom-left)          │ map  │  │  ← minimap ~15% viewport width
└──────────────────────────────────────────────┘
```

- **HUD**: score top-left, timer top-right (`left-5/right-5 top-4`). Nothing
  else on screen during play.
- **Minimap**: bottom-right, ~15% of viewport width, world aspect ratio, 2 px
  white fish dots and a 3 px accent predator dot.
- **Joystick**: fixed bottom-left and **invisible** (Session 8 design
  decision; ROADMAP O3/O4 question it). Base center sits at
  `JOYSTICK_MARGIN + JOYSTICK_RADIUS` = 108 px from the left and bottom edges,
  *plus* the safe-area insets, with an 80 px activation radius. The insets add
  to the margin; they don't replace it. The 48 px margin clears Android's
  gesture-nav strip and the inset clears cutouts. If one replaced the other,
  one of those fixes would silently regress.

## Elevation & Depth

Depth is mostly **light, not shadow**: glows on the canvas, translucency and
blur on overlays.

| Layer (bottom → top) | Treatment |
|---|---|
| World canvas | Opaque navy fill every frame |
| Attract-mode canvas (start screen only) | Same art, `pointer-events: none`, beneath all UI |
| Screensaver layer (`z-10`, screensaver mode only) | Fully transparent, and the only element on screen. Taps exit on touch; hides the mouse cursor when idle. |
| HUD | Plain text over the canvas, `pointer-events: none` |
| Pause overlay | `slate-950/70` scrim + `backdrop-blur-sm`. The frozen game stays visible behind it. |
| Settings (`z-10`), Tutorial (`z-20`) | Opaque navy. These are full screens, not overlays. |
| Leaderboard overlay (`z-30`) | `slate-950/80` scrim + `backdrop-blur-sm`, `slate-900` card with a `slate-700` border |
| Rotation toast (`z-50`) | `slate-900/90` pill, `ring-1 ring-slate-700`, `shadow-lg` |

**Canvas glow** is `shadowBlur`, applied per object, and it is the most
expensive thing the renderer does (ROADMAP O9). There are two uses:

- Shark: `shadowBlur 12`, `rgba(0,188,212,0.4)`, always on. The eye is drawn
  with blur reset to 0.
- Fleeing fish: `shadowBlur 14`, `#9BF6FF`, always on in-game. Attract mode
  passes `glow = false` so the idle background stays cheap and flat.

**Edges**: UI controls are defined by 1 px `slate-700`/`slate-600` borders,
not fills. Only primary buttons are solid.

## Shapes

**Sprites are straight lines only.** The only curve anywhere on the canvas
is the shark's eye.

- **Fish**: a kite/diamond about 17 × 8 px, sharp at the nose (+7) and the
  rear (−5), widest in the middle, with a small separate rhombus tail block
  behind it in a lighter shade. There is no eye. Calm: `#E8EDF0` body and
  `#C0C8D0` tail. Fleeing: `#00BCD4` body and `#00A0B4` tail.
- **Shark**: one continuous outline about 56 × 20 px (Session 10, traced from
  a reference silhouette). It runs snout → raked-back dorsal fin → back →
  forked caudal tail (larger upper lobe, notch into the body, no gap) →
  belly fin → lower jaw. A seam line marks the dorsal fin base. The body
  is `#0d1f2d` with a 1.5 px stroke at `rgba(0,188,212,0.6)`, plus a
  1.8 px-radius red `#FF4444` eye high near the front.
  **The nose tip sits at local x = +28 = `SHARK_MOUTH_OFFSET`, which is the
  catch point.** Changing the sprite's length means changing that constant
  too, or the visible mouth and the hitbox drift apart.
- Both sprites rotate to face their velocity. The shark only updates its
  heading above `ROTATION_VELOCITY_THRESHOLD` so it doesn't jitter at rest.
- **Particles**: 8–12 bubbles, radius 1.5–3.5 px, `#bfe9ff`.
- **Favicon and PWA icons** are a separate illustration, not traced from the
  sprite: a teal shark head with open jaws chasing an orange fish on a navy
  tile, drawn in VectorCraft. `favicon.svg` is the source for the rounded
  icons. `apple-touch-icon.png` and `icon-maskable-512.png` are full-bleed
  because the phone rounds or masks them itself.

**UI radii** follow a clear hierarchy:

| Radius | Used for |
|---|---|
| `rounded-md` (0.375rem) | Leaderboard rows, platform-toggle segments, minimap |
| `rounded-lg` (0.5rem) | Corner controls, difficulty chips, text input, small buttons |
| `rounded-xl` (0.75rem) | Primary and secondary action buttons, settings rows |
| `rounded-2xl` (1rem) | Leaderboard card |
| `rounded-full` | Toast, toggle switch, tutorial dots |

## Motion & Micro-interaction

The simulation runs at a fixed **60 fps cap** (`TARGET_FPS`) regardless of
display refresh rate. Motion is frame-normalized, so it looks the same at
60 Hz and 120 Hz. UI motion is minimal and always short.

The format (v0.4.0) has no motion token schema, so the timings live here
rather than in the front matter, where export would silently drop them.

| Motion | Duration | Delay | Easing | Where |
|---|---|---|---|---|
| press | 150ms | none | `cubic-bezier(0.4, 0, 0.2, 1)` (Tailwind `transition`) | `active:scale-95` on every button |
| toast-fade | 300ms | 1000ms | `cubic-bezier(0.4, 0, 0.2, 1)` | Rotation toast in and out |
| timer-pulse | 2000ms | none | `cubic-bezier(0.4, 0, 0.6, 1)` (Tailwind `animate-pulse`) | HUD timer under 10 s |
| catch-shake | 50ms (3 frames) | none | linear | Screen shake on catch |
| particle-burst | 333ms (20 frames) | none | ease-out | Catch bubbles |

**The catch is the core feedback beat.** Everything fires on the same frame:

1. The fish disappears immediately.
2. A bubble burst of 8–12 particles appears at the fish's position. They
   drift upward and decelerate over 20 frames (~333 ms). Particles live in
   world space, so the burst stays put as the camera moves.
3. The score increments with a +1 pop.
4. Screen shake: 3 frames, 4 px offset (`SHAKE_FRAMES`, `SHAKE_OFFSET`).
5. `Bubble_Pop.mp3` plays (unless audio is off).

**Other cues:**

- **Flee color**: fish switch to teal the moment they're inside the
  difficulty's flee radius, so the school ripples teal outward from the
  predator.
- **Timer**: under 10 seconds the timer turns `#ff4d4d` and pulses
  (`animate-pulse`, 2 s).
- **Button press**: every button uses `transition active:scale-95` (settings
  rows use `0.98`). There are no hover-dependent affordances, because touch
  has no hover.
- **Rotation toast**: fades in 1 s after the start screen loads, stays 4 s,
  fades over 300 ms, and shows once per session.
- **Attract mode**: the start screen's background runs an autonomous shark
  (seek nearest fish blended with a slow wander, turn-rate limited so it glides
  rather than jitters) through a 50-fish (mobile) or 70-fish (desktop) school. Caught
  fish respawn elsewhere. It's decorative, so there's no glow, no sound, and
  no input.
- **Screensaver mode** hides every start-screen control and leaves only the
  attract scene (see GDD.md "Screensaver Mode"). The scene stays mounted
  through it.
- **Audio** is part of the feedback layer: an ambient loop that carries
  seamlessly from the start screen into play, plus catch, game-over, and
  new-best stings. The full table is in GDD.md "Sound Design".

## Voice & Content Strategy

Short, confident, slightly playful. Name the action, then get out of the way.

- **Tagline:** "Outmaneuver. Outsmart. Outscore."
- **Theme-agnostic copy (Session 12).** User-facing strings avoid species
  nouns (shark, fish, school, hunt) so they survive the v2 Sky theme swap.
  Say "the predator", "prey", "You caught 12" (not "12 fish"). The only theme
  word in the UI is the name of the theme itself.
- **No em dashes in user-facing copy (Session 12).** Use a period, colon, or
  semicolon instead.
- **Tutorial slides:** "Predator Instinct" / "On the Prowl" / "60 Seconds".
  Each title has one or two plain sentences, and slide 2 covers both control
  schemes.
- **Errors describe the player's situation, not the server's.** Offline says
  "You're offline", not "Couldn't load scores" (ROADMAP A10 is still open
  for the leaderboard overlay).
- **Celebrate sparingly:** 🎉 appears only on a new personal best and a
  successful leaderboard add. Other emoji are functional icons: ⚙ 🔊 🔇 🔄. The
  screensaver control is an inline SVG (four corner brackets), not a glyph,
  because the fullscreen codepoints render inconsistently across fonts.

## Components

### Buttons

- **Primary** (Play, Play Again, Resume, Next, Add to leaderboard): solid
  `primary` fill, `slate-900` text, bold, `rounded-xl`. There's only one per
  screen, and it's the thing compact mode must never clip.
- **Secondary** (Leaderboard, Menu, Quit, Close, Full Leaderboard):
  transparent, 1 px `slate-600` border, `slate-200` semibold `text-sm`,
  `rounded-xl` (`rounded-lg` in the leaderboard overlay).
- **Tertiary** ("How to play"): bare `slate-400` text, underline on hover.
- **Corner control** (⚙, 🔊/🔇, Skip, ✕): `rounded-lg`, 1 px `slate-700`
  border, `px-3 py-2`, offset by safe-area insets.
- **Screensaver control** (bottom-left of the Start screen): a corner control
  with `min-h-11 min-w-11` (44 px, meeting the touch minimum that the other
  corner controls don't yet, ROADMAP O1). The rotation toast sits at
  `5rem` from the bottom so it clears this button on a 360 px portrait phone.

### Selection

- **Difficulty chips**: a three-way single select with a 2 px border.
  Selected chips use `primary` for both the border and the text; unselected
  chips use a `#334155` border and `#94a3b8` text.
- **Leaderboard difficulty tabs** (`leaderboard-tab`, `-active`):
  text-only. Active is `primary`, inactive is `text-faint` (`#64748b`).
- **Tutorial dots** (`tutorial-dot`, `-active`): 8 px circles, `border`
  (`#334155`) for other slides and `primary` for the current one.
- **Platform toggle**: a segmented pill inside a `slate-700`-bordered
  `rounded-lg` track. The active segment is solid `primary` with `slate-900`
  text and uppercase `text-xs`. It's view-only and never changes the
  platform a score submits under.
- **Toggle switch** (Settings → Sound): a 44 × 24 px track (`primary` on,
  `#475569` off) with a 20 px white knob, inside a full-width
  `slate-800/40` settings row.

### Data display

- **HUD**: score (`hud-numeric`, `#f2f6f8`) with the mode label under it,
  and the timer, which turns `#ff4d4d` and pulses under 10 s.
- **Leaderboard row**: `slate-800/50`, `rounded-md`, 16rem wide. Each row has a
  monospace rank, a truncated name, and the score in `primary` with
  `tabular-nums`. Empty and error states are a single `text-sm` line.
- **Minimap**: a translucent navy panel, `rounded-md`, 1 px white border at
  15% opacity, 2 px square fish dots, and a 6 px `primary` predator dot.
- **Text roles**: `body-copy` (`slate-300`) is the start-screen tagline and
  tutorial slide text. `section-label` (`slate-500`, uppercase, wide
  tracking) heads groups like "Difficulty", "Audio", and "Top scores".
  `status-success` is "Added to leaderboard! 🎉"; `status-error` covers
  submit and load failures.

### Canvas parts

The sprites, particles, and minimap are drawn with Canvas 2D, not DOM
elements, but they're listed as components so every game color is bound to
the part it paints. The format only has `backgroundColor` for this, so on a
canvas part it means "the paint for this part", whatever kind it is:

| Component | Paint | `size` means |
|---|---|---|
| `sprite-fish-*`, `sprite-fish-*-tail`, `sprite-shark` | Fill | (width × height) |
| `sprite-shark-eye`, `catch-particle`, `minimap-*-dot` | Fill | Diameter (particles vary 3 to 7 px) |
| `sprite-shark-outline`, `minimap-border` | Stroke | Line width |
| `sprite-fish-fleeing-glow`, `sprite-shark-glow` | `shadowColor` | `shadowBlur` |

The source of truth for these values is `theme.fish`, `theme.shark`,
`theme.particle`, and `theme.minimap` in `constants/theme.js`.

### Inputs

- **Name input**: `slate-900` fill, `slate-600` border (`slate-400` on focus),
  centered text, 20-character max. It sits beside its Submit button in
  compact mode and above it otherwise.

## Do's and Don'ts

**Do**

- Keep the primary action of every screen visible at **851 × 393** with no
  scrolling, and verify on a real device. jsdom has no layout engine, so a
  unit test can prove which branch rendered but not that it fits.
- Use `useCompactViewport()` for height-constrained layout, and add the
  `overflow-y-auto` / `min-h-full` scroll fallback to any new overlay screen.
- Offset every corner-anchored control by `var(--safe-*)`.
- Keep `<meta name="theme-color">`, the manifest's `theme_color` and
  `background_color`, `index.css`'s body background, and `theme.background`
  all at `#0a1628`.
- Keep sprites straight-line and keep the shark's nose on
  `SHARK_MOUTH_OFFSET`.
- Keep copy theme-agnostic and free of em dashes.
- When adding a theme, add one entry to `THEMES` in `constants/theme.js` and
  keep this file's tokens in sync.

**Don't**

- Don't re-add `maximum-scale` or `user-scalable=no` to the viewport meta.
  Blocking pinch-zoom fails WCAG 1.4.4, and `touch-action: none` on the
  canvas already stops gameplay gestures.
- Don't use width-based `sm:` type scaling on phone-facing screens without
  `!isCompact`.
- Don't put the leaderboard's scroll container on the whole card.
- Don't add glow to attract-mode fish, or more per-object `shadowBlur` to
  the hot draw path, without measuring.
- Don't use game teal `#00BCD4` for UI, or UI accent `#4fd1e0` for sprites.
- Don't rely on hover for anything essential.

**Known gaps (tracked, not yet fixed)**

- Most secondary controls are under the 44 px minimum touch target (ROADMAP O1).
- `text-xs` carries real information in a few places (ROADMAP O23).
