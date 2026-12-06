# Roadmap — Hunter

Canonical scope lives in [GDD.md](GDD.md). This is the condensed view: what
shipped, what's planned, and the open mobile-audit backlog. How the completed
fixes were diagnosed and built is in [LEARNINGS.md](LEARNINGS.md).

---

## v1 — Shipped (June 2026)

Ocean theme only. Live at [hunter.job-joseph.com](https://hunter.job-joseph.com).
This is a snapshot at ship time. Several items have since been superseded
(see the next section).

- ✅ **Core loop** — start screen → 60s hunt → end screen → play again
- ✅ **Boids simulation** — separation, alignment, cohesion, flee, and edge repulsion, all running on Canvas at 60fps
- ✅ **Predator control** — mouse (desktop) / drag-to-steer touch with offset (mobile); hard stop at world edges
- ✅ **Catch mechanic** — mouth-point vs fish hitbox, with particle burst, score pop, screen shake, and catch sound
- ✅ **World + camera** — finite bounded lake (viewport-scaled), predator-centered camera clamped to bounds
- ✅ **Minimap** — bottom-right overlay of prey + predator positions
- ✅ **Fish count** — per difficulty (Easy 70 / Normal 60 / Hardcore 50), the same on every device; the old 30 mobile / 50 desktop split was removed (see GDD.md). Attract/screensaver scene is per-platform (50 mobile / 70 desktop)
- ✅ **Timer** — 60s countdown, red pulse under 10s
- ✅ **Scoring** — +1 per catch (no multiplier)
- ✅ **HUD** — score (top-left), timer (top-right), minimal
- ✅ **Pause** — on fullscreen exit / Android back gesture, with resume + quit
- ✅ **Fullscreen + landscape lock** — with graceful fallback for iOS Safari
- ✅ **Sound** — ambient loop, catch, and timer-end (Tone.js), with persisted mute toggle
- ✅ **Personal best** — stored in `localStorage`
- ✅ **Leaderboard** — opt-in submit on new PB; global top 10 via FastAPI + SQLite
- ✅ **Difficulty modes** — Easy / Normal / Hardcore (shark speed 4.0 / 3.8 / 3.6)

## Shipped since v1 (Sessions 7–26)

- ✅ **Virtual joystick** — invisible, fixed bottom-left; replaced drag-to-steer
- ✅ **Difficulty redesign** — scales fish flee behavior + count (70 / 60 / 50), shark speed constant
- ✅ **Real audio** — four MP3s replaced Tone.js; one audio toggle shared by three UIs
- ✅ **Six leaderboards** — difficulty × platform; top-10 qualification prompt; per-difficulty PB
- ✅ **Onboarding** — first-play tutorial, settings panel, portrait rotation toast
- ✅ **Sprite redesign** — kite fish, angular shark; favicon + PWA icons traced from the sprite
- ✅ **Attract mode** — autonomous Boids background on the start screen
- ✅ **Screensaver mode** — bottom-left button hides all start-screen UI and goes
  fullscreen; Esc / tap exits; wake lock + idle cursor hide
- ✅ **Test suites** — Vitest/jsdom (304) + pytest (40)
- ✅ **Installable PWA** — manifest, service worker, offline shell, offline-aware submit
- ✅ **Mobile hardening** — lifecycle, layout, safe-area, and performance phases (see Phase log)

---

## v2 — Planned

Committed direction, out of scope for v1.

- **Sky theme** — eagle predator + bird murmuration (shares v1 physics)
- **Combo multiplier** — 2× for 2 catches within 1.5s, 3× for 3, etc.
- **Option B mode** — play as a fish and survive the predator
- **Mobile haptics** — vibration feedback on catch
- **Particle variety per theme**
- **Background parallax layers**
- **Meta-progression coins system** — earn coins per catch, spend to unlock flee radius circle (50 coins) and glow on fleeing fish (100 coins)
- **Fleeing fish color options in settings** — teal default, pink, gold, red

---

## v3 — Ideas

Worth considering, not committed.

- **Leaderboard moderation** — filtering / reporting for submitted names
- **Tournament mode** — time-boxed competitive runs
- **Embed on job-joseph.com** — surface Hunter directly in the portfolio site

---

## Mobile audit backlog (Session 19)

Session 19 was a report-only audit of phone play, targeting a Samsung Galaxy
S23 FE in landscape (≈ 851 × 393 CSS px, DPR ≈ 2.75). It produced Finding 0,
bugs **B1–B14**, opportunities **O1–O28**, and an addendum **A1–A15**. Tags:
**[code]** means confirmed by reading source; **[device]** means it needs
verification on the phone.

The full original analysis (height budgets, line references, test-impact
tables) is preserved in commits `741944f` and `2f3f8da`. Run `git show` on
them if you need the detail behind an item below.

### Done

| ID | Fix | Session · commit |
|---|---|---|
| Finding 0 | Real PWA: generated manifest + service worker (`vite-plugin-pwa`) | 21 · `488b23f` |
| A6 | Offline submission blocked with a plain message (block, not queue) | 21 |
| A7 | `/api/*` NetworkOnly | 21 |
| A8 | `index.html` NetworkFirst; `navigateFallback: null` | 21 |
| A9 | Audio CacheFirst + `rangeRequests` (offline playback of all four sounds on a fresh install still worth a device check) | 21 |
| O27 | `<meta name="theme-color" content="#0a1628">` | 21 |
| — | Device-found bugs: stale-closure PB difficulty, reconnect race, fish escaping the world | 22 · `3efc101` |
| A2 | Pause on `visibilitychange` + `dtSeconds` clamp at 0.25 s | 23 · `82fd1f2` |
| B8 | Joystick/mouse input cleared on hidden/blur | 23 |
| B9 | `JOYSTICK_MARGIN` 40 → 48 (clears Android gesture strip) | 23 |
| B10 | RotationToast re-evaluates on rotate | 23 |
| B11 | Orientation lock released on `exit()` | 23 |
| B13 | Pinch-zoom re-enabled (WCAG 1.4.4) | 23 |
| O21 | Standalone-mode pause via `visibilitychange` | 23 |
| B1, B4, B5, B6 | Compact layouts, scroll fallback, leaderboard list-only scroll | 24 · `b4e9693` |
| B3 | Safe-area insets on corner controls + joystick touch geometry | 24 |
| O24, O25 | Shared `useCompactViewport()`; width-based `sm:` gated behind `!isCompact` | 24 |
| O8 | `MAX_DEVICE_PIXEL_RATIO = 2` (game in 25, attract mode in 26) | 25 · `2e7637d` |
| O10 | `TARGET_FPS = 60` with carried-forward time (game in 25, attract mode in 26) | 25 |
| O11 | **Partial:** hot-loop `*Into`/`*InPlace` variants. Follow-ups are open below | 25 |
| B12 | Settings/Pause compact + scroll fallback + safe-area (consistency, not a clipping fix) | 26 · `a5b3c5b` |
| A1, A3 | A1 corrected B8's "clock freezes" claim. A3's desktop exposure is now bounded by A2's clamp | — |
| A11–A15 | Test-impact analysis; acted on in Phase 0 (fail-first tests, `test/deviceStubs.js`) | 20 · `d8a84d0` |

Current behavior for all of the above is specified in SPEC.md and DESIGN.md.

### Open

Each entry gives the problem, then the proposed fix.

**Layout and input**

- **B2 [code]** `html, body, #root { height: 100% }` resolves to the *large*
  viewport on Android Chrome, so about 56 px sits under the URL bar in a
  browser tab (not in standalone mode). → `height: 100dvh` with a `100%`
  fallback.
- **B7 [code/device]** The soft keyboard can cover the End screen's name
  input in landscape, and nothing listens to `visualViewport`. → Keep the
  focused input in view on `visualViewport` resize, or move name entry into
  its own modal step. First check whether Chrome uses full-screen extract
  mode.
- **B14 [device]** `startGame` sizes the canvas right after `await enter()`,
  but the fullscreen + rotation animation may finish later. A round started
  from portrait may get a portrait-shaped world; the minimap's aspect ratio
  is the tell. → Wait for `resize`/`orientationchange` (with a short timeout)
  or a double rAF before sizing.
- **O1 [code]** Most secondary controls are 26–40 px tall, under the 44 px
  touch minimum, and the difficulty chips are only 8 px apart. →
  `min-h-11 min-w-11` on touch devices or invisible hit-area padding, plus a
  wider chip gap.
- **O2 [code]** The game is left-hand-only: the joystick is pinned
  bottom-left and the minimap sits bottom-right under the resting right
  thumb. → A handedness setting that mirrors both.
- **O3 [device]** The joystick is fixed and invisible, so a touch outside the
  80 px activation circle silently does nothing. → Trial a floating joystick
  whose base spawns where the thumb lands in the left half.
- **O4 [code]** `joystickRef` is populated every frame but never drawn
  (`Tutorial.jsx` already has a `drawJoystick()`). → A low-opacity ring and
  knob while active.
- **O5 [code]** No dead zone and a linear response curve. → An ~8 px dead
  zone plus a squared-magnitude curve. This breaks two linearity tests by
  design.
- **O6 [code]** The hitbox is tuned for mouse precision. → A
  platform-scaled hitbox. Note that the A4 data doesn't show mobile needs a
  handicap.
- **O7 [code]** No haptics. → `navigator.vibrate(15)` next to `playCatch()`.
- **O19 [code]** Fullscreen and orientation-lock failures are swallowed, so
  a player can end up mid-round in portrait with a URL bar and no hint. →
  Check `document.fullscreenElement` after `enter()` and show a persistent
  hint on failure.
- **O20 [code]** The rotation hint is one-shot and start-screen-only. → A
  portrait-blocking overlay during play when the lock isn't held (also covers
  B14).
- **O22 [code]** There's no pause button on mobile; the only way to pause is
  a system gesture. → A small top-centre HUD pause button, with
  `pointer-events-auto` on just that element.
- **O23 [code]** 12 px `text-xs` carries real information: the difficulty
  label, mode label, platform toggle, and top-scores header. → A 14 px floor
  for informational text on touch devices.
- **O26 [code]** There's no `overscroll-behavior: none` on `html, body`.
  That matters more now that the overlays scroll. → Add it.
- **O28 [code]** `getPlatform()` is `maxTouchPoints > 0`, so touchscreen
  laptops submit to the mobile boards. → Combine it with
  `matchMedia('(pointer: coarse)')`, or classify by the input actually used.

**Performance and battery**

- **O9 [code]** `shadowBlur` on every fleeing fish is the most expensive draw
  operation. → A pre-rendered glow sprite, a cheap two-pass halo, or a cap on
  simultaneous glows, keeping the appearance unchanged.
- **O11 follow-ups** (iced in Session 26 because there's no observed
  symptom): the per-force temporary `{x, y}` vectors in `updateFish`, and
  `game/attract.js`'s own allocation pattern. Revisit only with a profiled
  symptom.
- **O12 [code]** Boids is O(n²) with three separate neighbor passes, about
  14.7k distance checks per frame at 70 fish. → A fused single pass (~3×
  fewer) or a uniform spatial grid.
- **O13 [code]** `getContext('2d')` is called without `{ alpha: false }`,
  even though the background is opaque every frame. → Add it, and A/B
  `desynchronized: true` for joystick latency.
- **O14 [code]** `App.jsx` re-fetches `getContext('2d')` every frame for both
  the main canvas and the minimap. → Cache the contexts in refs in
  `sizeCanvas`.
- **O15 [code]** The minimap redraws at the full frame rate. → Throttle it to
  every Nth frame, with N as a constant in `boids.js`.
- **O16 [code]** The attract loop keeps running under the opaque
  Tutorial/Settings/Leaderboard overlays. → Wire its existing
  `startLoop`/`stopLoop` to overlay visibility.
- **O17 [code]** Attract mode runs forever on an idle start screen with the
  screen on. → Freeze it to a static frame after ~60 s with no input.
  **Screensaver mode must be exempt** — it is meant to run indefinitely
  (and holds a wake lock), so a freeze would defeat it.
- **O18 [code]** Every one-shot SFX calls `new Audio()`, and each one also
  goes through the service worker. → A small pre-decoded pool.

**Leaderboard and offline**

- **A4 (observation)** The live boards show mobile outscoring desktop on
  every difficulty. That contradicts the "desktop is harder" reason for the
  platform split (see the `get_leaderboard` docstring). The sample is small,
  but the premise is worth revisiting.
- **A5 [code, optional]** Scores are client-asserted and there's no rate
  limit. → A Cloudflare WAF rate-limit rule on `POST /api/leaderboard`. It
  can't be in-app, because every request arrives from the tunnel's IP.
  Optionally, send the round duration with the score. Not urgent.
- **A10 [code]** The Leaderboard overlay says "Couldn't load scores" when the
  player is simply offline; the End screen already tells these apart. →
  Connectivity-aware copy, plus a small offline indicator on the start
  screen.

---

## Phase log

| Session | Phase | Scope | Commit |
|---|---|---|---|
| 19 | Audit | Report only: Finding 0, B1–B14, O1–O28, A1–A15 | `741944f`, `2f3f8da` |
| 20 | Phase 0 | Fail-first blind-spot tests (3 intentionally red) | `d8a84d0` |
| 21 | Phase 1 | PWA + offline submit UX | `488b23f` |
| 22 | Phase 1.5 | Device-found bugs: PB difficulty, reconnect race, wall escape | `3efc101` |
| 23 | Phase 2 | Lifecycle and input (A2, B8–B11, B13, O21); Phase 0 tests turn green | `82fd1f2` |
| 24 | Phase 3 | Layout and safe-area (B1, B3–B6, O24, O25) | `b4e9693` |
| 25 | Phase 4 | Performance (O8, O10, O11 partial) | `2e7637d` |
| 26 | — | B12 + AttractBackground DPR/frame-cap parity | `a5b3c5b` |

Every phase was verified on the S23 FE and followed by a docs-sync commit.
