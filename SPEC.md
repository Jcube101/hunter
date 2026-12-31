# SPEC.md — Hunter: Technical Specification

> Quick-reference for the tech stack, API contracts, data models, and
> infrastructure. If you're returning to this project after a gap, start here
> and GDD.md — everything else follows from these two. Visual and layout rules
> are in DESIGN.md; the reasoning behind non-obvious decisions is in
> LEARNINGS.md.

---

## Stack Overview

| Layer | Technology | Why |
|---|---|---|
| Game engine | HTML Canvas (vanilla JS) | 60fps with 50+ agents requires direct canvas control — no React re-renders in the game loop |
| Frontend framework | React 18 + Vite 6 | UI shells only (start/end/pause screens) — game loop runs outside React |
| Styling | Tailwind CSS 4 | UI screens only — canvas styled directly |
| Backend | FastAPI (Python 3.11) | Standard Pi stack, serves both API and static frontend |
| Database | SQLite 3 | Single-table leaderboard, no concurrent writes, no migration complexity |
| Audio | HTML5 Audio (mp3) | Real recorded sounds in public/audio/ — ambient loop + SFX |
| PWA | vite-plugin-pwa (Workbox `generateSW`) | Installable, offline shell; no hand-written service worker |
| Server | systemd service `hunter` | Type=simple, auto-restart, same pattern as all Pi services |
| Tunnel | Cloudflare Tunnel `pi-home` | hunter.job-joseph.com → localhost:8013 |

---

## Repository Layout

Tests sit next to the code they cover (`*.test.js[x]`), so they're omitted below.

```text
hunter/                              ← repo root
    frontend/
        src/
            components/              ← React UI only, no game logic
                StartScreen.jsx      ← title, difficulty, Play/Leaderboard/How to play
                EndScreen.jsx        ← score, PB, qualify-to-submit, top preview, offline handling
                PauseScreen.jsx
                Leaderboard.jsx      ← LeaderboardOverlay + LeaderboardList + API client + qualifies()
                Settings.jsx         ← sound toggle
                Tutorial.jsx         ← 3-slide first-play overlay (canvas illustrations)
                RotationToast.jsx    ← portrait hint, once per session
                ScreensaverLayer.jsx ← transparent exit layer (tap on touch, idle cursor hide) in screensaver mode
                AttractBackground.jsx← start-screen Boids sim; own canvas + rAF loop
                Minimap.jsx
                HUD.jsx              ← score + timer overlay
            hooks/
                useGameLoop.js       ← rAF loop, dt/dtSeconds, frame cap
                useBoids.js          ← school state, double-buffered tick
                useInput.js          ← mouse (desktop) + invisible fixed joystick (mobile)
                useSound.js          ← HTML5 Audio: ambient loop + catch/end/congrats SFX
                useFullscreen.js     ← Fullscreen API + orientation lock/unlock; enter({ lockOrientation })
                useWakeLock.js       ← Screen Wake Lock while screensaver mode is active
                useCompactViewport.js← isCompact (innerHeight < 500)
            constants/
                boids.js             ← ALL tuning parameters (see GDD.md)
                theme.js             ← theme palettes (see DESIGN.md)
            game/                    ← pure JS, no React
                boids.js             ← Boids forces + updateFish/updateSchool (+ *Into variants)
                predator.js          ← stepPredator (+ stepPredatorInto), resolveCatches
                attract.js           ← attract-mode autonomous shark + respawn
                renderer.js          ← drawFish/drawShark/drawSchool/drawMinimap
                particles.js         ← bubble burst lifecycle + draw
                camera.js            ← world ↔ screen transform, clamped to world
            utils/                   ← personalBest.js, platform.js, time.js
            test/                    ← setup.js, deviceStubs.js (visibility/orientation/visualViewport stubs)
            settings.js              ← audio setting single source of truth
            App.jsx                  ← screen router + game wiring (start → game → end)
            main.jsx
        public/                      ← favicon.ico/.svg, app icons (*.png), audio/*.mp3
        index.html
        vite.config.js               ← React + Tailwind + PWA plugins, /api dev proxy
        vitest.config.js
        tailwind.config.js
        package.json
    backend/
        main.py                      ← FastAPI app
        tests/                       ← pytest suite
        leaderboard.db               ← SQLite (gitignored, auto-created)
        hunter.service               ← systemd unit
        requirements.txt / requirements-dev.txt
    CLAUDE.md  GDD.md  SPEC.md  DESIGN.md  LEARNINGS.md
    README.md  ROADMAP.md  CONTRIBUTING.md  .gitignore
```

---

## Frontend Architecture

### The React / Canvas Boundary

This is the most important architectural decision in the codebase.

**React owns:** Start screen, end screen, pause overlay, HUD (score + timer),
minimap. Anything that is UI, not game.

**Canvas owns:** The entire game simulation — fish positions, shark position,
particle effects, world rendering, camera transform. The canvas element is
rendered once by React and then handed off. React never touches it again
during gameplay.

The game loop runs in `useGameLoop.js` via `requestAnimationFrame`. It reads
input from refs (not state), updates simulation, and draws to canvas — all
without triggering React re-renders. Score and timer are written to refs
during the loop and synced to React state only at meaningful intervals
(every second for timer, on each catch for score). This keeps the UI
responsive without killing frame rate.

### Vite Config

```js
// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({ registerType: 'autoUpdate', manifest: { /* ... */ }, workbox: { /* ... */ } }),
  ],
  server: {
    proxy: {
      '/api': 'http://localhost:8013'   // dev only, same-origin in production
    }
  },
  build: {
    outDir: 'dist'
  }
})
```

### PWA (Session 21)

Hunter is a genuine installable PWA. Manifest and service worker are both
generated by `vite-plugin-pwa` (`generateSW` mode), and nothing in the repo
hand-writes either. `registerType: 'autoUpdate'` plus the plugin's default
`injectRegister` mean the build injects its own registration script into
`index.html`; `main.jsx` is untouched.

**Manifest** (`display: 'standalone'`, `theme_color`/`background_color:
'#0a1628'`, `start_url: '/'`):

- `orientation: 'any'`, deliberately **not** `'landscape'`. A manifest lock
  applies to every screen. Gameplay locks landscape imperatively in
  `useFullscreen.js`, scoped to play only.
- Icons: `icon-192.png` and `icon-512.png` (`purpose: 'any'`), plus
  `icon-maskable-512.png` (`purpose: 'maskable'`, art scaled to the safe zone).

**Caching strategy** (Workbox `runtimeCaching`, all declarative, no
hand-written service worker code):

| Route | Strategy | Why |
|---|---|---|
| Navigation requests (`index.html`) | NetworkFirst, `hunter-shell` cache | Vite content-hashes `/assets/*`, but `index.html`'s URL never changes across deploys. A cache-first (or default-precached) `index.html` would strand every installed user on whatever build they first installed, with no recovery short of clearing site data |
| Hashed JS/CSS + icons + manifest | Precached (Workbox `globPatterns`) | Content-hashed filenames make this safe: a new deploy gets new filenames, so precaching can't serve stale code |
| `public/audio/*.mp3` (4 files, ~184KB) | CacheFirst + `rangeRequests: true`, `hunter-audio` cache | See below |
| `/api/*` | NetworkOnly, always | A stale cached leaderboard response isn't just cosmetic: `qualifies()` reads the last entry's score as the live 10th-place cutoff, so a stale response can offer submit for a score that no longer ranks, or hide it for one that does |

**Invariants (re-check after any `vite-plugin-pwa` upgrade by reading the
generated `dist/sw.js`):**

- `index.html` is **excluded** from the precache (`globPatterns` has no
  `html`) **and** `navigateFallback: null` is set. The plugin's default
  fallback registers a precache-bound navigation route ahead of
  `runtimeCaching` and silently defeats NetworkFirst.
- The MP3s are **not** precached. Workbox's precache route doesn't support
  Range requests, and Chrome can request `<audio>` by byte range, which
  produces silent audio in the installed app only. The trade-off is that the
  three one-shot SFX cache on first play, not at install.

Background: LEARNINGS.md §6.

### Offline Behavior (Session 21/22)

`EndScreen.jsx` distinguishes **offline** from **the fetch merely failed**
via `navigator.onLine`, listening for `online`/`offline` events for the
lifetime of the screen.

- **Offline:** submission is blocked outright: no name input, no POST, just
  a plain message. This applies regardless of personal-best status, because
  `qualifies()` needs a live board. Queuing was considered and rejected
  (LEARNINGS.md 6.5).
- **Online but the fetch failed:** falls back to the personal-best rule
  (show the prompt on a new PB).
- **The personal-best flourish always shows**, because it's computed from
  `localStorage`.
- On reconnect, the preview fetch is retried. A **request-id guard** in
  `loadPreview()` ignores any response superseded by a newer request. An
  offline request can reject long after a successful retry (LEARNINGS.md
  3.2).

### Round Lifecycle and Input (Session 23)

**Pausing.** Two independent paths call `pauseGame()`, either of which can
fire first:

- **Fullscreen exit** (`handleFullscreenExit`, `App.jsx`): fires on
  `fullscreenchange`. This covers desktop Escape/alt-tab and browser-tab back
  gestures.
- **`visibilitychange`** (`App.jsx`): fires when `document.hidden` becomes
  true during play. This covers standalone (installed) sessions, where
  backgrounding may never fire `fullscreenchange`.

`pauseGame()` only acts while `stateRef.current === 'playing'`, so whichever
path fires first wins and the other is a no-op.

**Clamps.** `useGameLoop.js` caps `dt` (motion) at 3 and `dtSeconds` (round
timer) at **0.25 s** per frame. The `dtSeconds` clamp is a backstop: the
visibility pause should stop the loop before a large gap occurs, but no
single frame can charge more than a quarter-second to the round clock
regardless.

**Stale input.** `useInput.js` clears `inputPosRef`/`joystickRef` on
`touchend`/`touchcancel`, **and** on `visibilitychange` (hidden) and window
`blur`, because an interrupted drag may never deliver a touch-end.

**Orientation lock.** `useFullscreen.js`'s `exit()` calls
`screen.orientation.unlock()`, guarded like the lock call.

### Screensaver Mode

`App.jsx` holds an explicit `screensaver` boolean, set only by the start
screen's bottom-left button (`onScreensaver`, passed only while no
Leaderboard/Settings/Tutorial overlay is open). It is **not** derived from
`document.fullscreenElement` or `isFullscreen` (LEARNINGS.md 4.6), and
`setGameState` clears it on any screen change.

- **Entry:** `enterScreensaver` sets the flag, then calls
  `enter({ lockOrientation: false })`. `enter()` runs synchronously so
  `requestFullscreen` stays inside the click's user gesture. The flag stays set
  whether or not fullscreen is granted (iPhone Safari has no Fullscreen API).
- **Rendering:** while the flag is set, `StartScreen` and `RotationToast` are
  unmounted and `ScreensaverLayer` is mounted. `AttractBackground` is **not**
  gated on the flag, so it stays mounted and never reseeds.
- **Exit paths:** (1) `fullscreenchange` to not-fullscreen, via
  `handleFullscreenExit` (real-fullscreen Esc, Android back gesture), since the
  browser consumes Esc itself; (2) a `keydown` Escape listener, active only
  while the flag is set, for the windowed fallback; (3) a tap on
  `ScreensaverLayer` when `isTouchDevice()`, handled on `click`, not
  `pointerdown`, so the tap's own click can't fall through onto the UI that
  reappears. (2) and (3) call `exitScreensaver`,
  which clears the flag and calls `exit()`.
- **Wake lock:** `useWakeLock(screensaver && isTouchDevice())` requests a
  `'screen'` lock on touch devices only (on desktop it would suppress the OS
  idle lock indefinitely), and re-acquires it when the tab becomes visible again
  (the browser drops it when hidden). Unsupported or denied is swallowed.
- **Cursor:** `ScreensaverLayer` hides the mouse cursor after
  `SCREENSAVER_CURSOR_IDLE_MS` (`constants/boids.js`) without movement.

### Layout and Safe-Area

The compact-viewport hook, per-screen variants, scroll fallback, leaderboard
list-only scroll, and `--safe-*` inset rules are specified in **DESIGN.md
"Layout"**. The one rule that lives in input code:

**Joystick insets compose with the margin.** `useInput.js` adds the
safe-area insets (read via `getComputedStyle`, cached in `insetRef`,
refreshed on `resize`/`orientationchange`) **on top of** `JOYSTICK_MARGIN`
(48px) to get the joystick's touch geometry. Keep the two additive. If one
substitutes for the other, either the Android gesture-strip clearance (B9)
or the cutout clearance (B3) silently regresses.

### Performance (Session 25)

Two named, deliberately-raisable constants in `constants/boids.js`:

- **`MAX_DEVICE_PIXEL_RATIO = 2`**, applied in `sizeCanvas` (`App.jsx`) and
  in `AttractBackground.jsx`. This is about 47% fewer backing-store pixels
  at DPR 2.75.
- **`TARGET_FPS = 60`**, read by `useGameLoop.js` and `AttractBackground.jsx`.
  Raising it later is a one-line change.

**Frame skip.** The rAF callback runs on every native frame but only calls
`update()`/`draw()` once `1000 / TARGET_FPS` ms (minus a small jitter
tolerance) have passed. **`lastRef` advances only on processed frames**, so
a skipped frame's time carries into the next processed frame's
`dt`/`dtSeconds`. Round length and motion are identical at 60 Hz and 120 Hz
(see the "frame cap" tests in `useGameLoop.test.js`). `AttractBackground`
duplicates this logic rather than sharing `useGameLoop.js`, on purpose (see
CLAUDE.md).

**Hot-loop allocation avoidance.** The hot path (`useBoids.js`, `App.jsx`)
uses buffer-reusing variants: `updateFishInto`/`updateSchoolInto`
(double-buffered), `stepPredatorInto` (in place), and
`updateParticlesInPlace`. The original pure functions are unchanged and are
what the unit tests exercise. Equivalence tests compare the two for exact
equality. `drawSchool` and `drawParticles` inline `worldToScreen`'s
arithmetic instead of allocating `{x, y}` per object. CLAUDE.md explains
which mutation pattern applies where.

---

## Backend Architecture

### FastAPI — main.py structure

```python
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import sqlite3, os

app = FastAPI()

# --- API routes FIRST ---

@app.get("/api/leaderboard")
def get_leaderboard(): ...

@app.post("/api/leaderboard", status_code=201)
def post_leaderboard(entry: LeaderboardEntry): ...

@app.get("/api/health")
def health(): return {"status": "ok"}

# --- Static files LAST — always ---
# Mounting before API routes causes StaticFiles to intercept /api/* → 404
app.mount("/", StaticFiles(directory="../frontend/dist", html=True), name="frontend")
```

### No CORS

Frontend and API share the same origin (hunter.job-joseph.com). No
CORSMiddleware. Do not add it.

### Python Dependencies

```text
fastapi
uvicorn[standard]
pydantic
```

No ORM. Raw sqlite3 (stdlib). No SQLAlchemy.

### systemd Unit

```ini
[Unit]
Description=Hunter Game API
After=network.target

[Service]
Type=simple
User=jcube
WorkingDirectory=/home/jcube/projects/hunter/backend
ExecStart=/home/jcube/projects/hunter/backend/.venv/bin/uvicorn main:app --host 0.0.0.0 --port 8013
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

---

## API Contracts

### GET /api/leaderboard?difficulty=easy|normal|hardcore&platform=desktop|mobile

Returns the top 10 scores **for that difficulty + platform**, ordered by score
descending. Each difficulty board is split by platform (desktop play is harder,
so scores aren't comparable) — 6 boards total.

- `difficulty` query param **required** — `easy`, `normal`, or `hardcore`.
- `platform` query param **required** — `desktop` or `mobile`.
- Missing or invalid either param → **400**.
- Empty array if no entries for that combination.

**Response 200:**
```json
[
  {
    "id": 1,
    "name": "Job",
    "score": 23,
    "theme": "ocean",
    "difficulty": "easy",
    "platform": "desktop",
    "created_at": "2026-06-28T10:30:00"
  }
]
```

Always returns an array. Max 10 items.

---

### POST /api/leaderboard

Submit an opt-in leaderboard entry. Only called when player explicitly
chooses to add their score.

**Request body:**
```json
{
  "name": "Job",
  "score": 23,
  "theme": "ocean",
  "difficulty": "easy",
  "platform": "desktop"
}
```

**Validation:**
- `name`: untrusted string. Cleaned server-side (`clean_name`): Unicode
  normalized (NFC); control chars, bidi overrides (e.g. U+202E), and
  zero-width/BOM chars stripped; internal whitespace collapsed; trimmed. Must be
  1–20 characters **after cleaning** (a 200-char raw ceiling rejects oversized
  payloads first). Blank/whitespace/invisible-only → 422.
- `score`: integer, `ge=0`, and capped **per difficulty** at that mode's fish
  count (Session 18): Easy ≤70, Normal ≤60, Hardcore ≤50 — a score above a
  mode's own fish count is impossible. Enforced by a model validator that runs
  after `difficulty` is parsed/normalized, so it applies regardless of field
  order in the request body.
- `theme`: enum — `"ocean"` only in v1
- `difficulty`: enum — `easy` / `normal` / `hardcore` (defaults to `normal`)
- `platform`: enum — `desktop` / `mobile`, **required** (invalid → 422)

**Response 201:**
```json
{ "status": "added" }
```

**Response 422:** Pydantic validation failure (malformed/oversized/unsafe input).

**Security posture (public, unauthenticated endpoint):**
- **SQL injection:** not possible — every query is parameterized (`?` placeholders).
- **XSS:** the API stores the raw (cleaned) name; the React client escapes on
  render (no `dangerouslySetInnerHTML`), so a name like `<b>hi</b>` is shown as
  literal text. Server-side cleaning is defense-in-depth, not the XSS boundary.
- **Rate limiting:** none in-app. The service sits behind the Cloudflare Tunnel,
  so `request.client.host` is the tunnel (all users share it) — an in-app per-IP
  limiter would be ineffective/incorrect. **Recommended:** a Cloudflare WAF
  rate-limiting rule on `POST /api/leaderboard` at the edge (correct client IP,
  no app changes). Submits are opt-in and capped at 10 per board, so abuse impact
  is low, but edge rate limiting is the right guard if it becomes a problem.

Covered by the backend test suite (`backend/tests/`, 40 tests) — see Testing below.

---

### GET /api/health

```json
{ "status": "ok" }
```

Used for manual verification after deploy and external monitoring (e.g. UptimeRobot).

---

## Data Model

### leaderboard table

```sql
CREATE TABLE IF NOT EXISTS leaderboard (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    score       INTEGER NOT NULL,
    theme       TEXT    NOT NULL DEFAULT 'ocean',
    difficulty  TEXT    NOT NULL DEFAULT 'normal',
    platform    TEXT    NOT NULL,             -- 'desktop' | 'mobile' (Session 11)
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Single table. No migrations framework — schema created on startup if not
exists. `init_db()` performs a one-time reset: if a pre-`platform` table is
found it is dropped and recreated (wiping old scores), then left untouched on
later startups. Leaderboard data is not critical, so drop-and-recreate on schema
change is acceptable.

---

## Client-Side Storage

| Key | Type | Value | When set |
|---|---|---|---|
| `hunter_pb_easy` | localStorage | integer | PB for Easy mode |
| `hunter_pb_normal` | localStorage | integer | PB for Normal mode |
| `hunter_pb_hardcore` | localStorage | integer | PB for Hardcore mode |
| `hunter_difficulty` | localStorage | `easy` / `normal` / `hardcore` | On difficulty select |
| `hunter_tutorial_seen` | localStorage | `"true"` | After tutorial completed or skipped |
| `hunter_setting_audio` | localStorage | `"true"` / `"false"` | Audio on/off toggle (default ON). Replaces the legacy `hunter_mute` (migrated once if a mute preference existed) |
| `hunter_rotation_toast_shown` | sessionStorage | `"true"` | After the portrait toast is shown (once per session) |

The old global `hunter_pb` key is retired (ignored if present). No cookies.
`sessionStorage` is used only for the once-per-session rotation toast. No IndexedDB.

The `hunter_setting_audio` preference is owned by a single source of truth —
`src/settings.js` — which caches it in memory and mirrors to localStorage. Every
consumer (settings panel, the audio hook, the start/pause toggles) reads the
**same live value** through `isAudioOn()`, so a toggle takes effect immediately
and can never go stale. (The glow-on-fleeing-prey setting was removed in
Session 15 — glow is now permanent, applied unconditionally by the renderer.)

---

## Infrastructure

| Item | Value |
|---|---|
| Pi hostname | jobpi |
| Pi user | jcube |
| Pi local IP | 192.168.1.63 |
| Project path | ~/projects/hunter/ |
| Port | 8013 |
| Service name | hunter |
| Public URL | https://hunter.job-joseph.com |
| Tunnel | pi-home (41ef69c7-77c9-449c-9c0b-5cfb09a18dae) |
| Tunnel config | ~/.cloudflared/config.yml |
| Auth | None — public game, no Cloudflare Access |

---

## Development Environment

### Pi (runtime)
- Python 3.11
- venv at `backend/.venv`
- Node.js (for build only — `npm run build` during deploy)

### Windows (development)
- VS Code or Cursor via local IP `192.168.1.63`
- Node.js + npm for frontend dev server
- `npm run dev` at localhost:5173 with Vite proxy → Pi backend

### Workflow

```text
Write code on Pi (VS Code)
  → git push
  → git pull on Windows (optional)
  → npm run build (frontend)
  → sudo systemctl restart hunter
  → curl /api/health to verify
```

### Testing (backend)

Backend API tests live in `backend/tests/` (pytest + FastAPI TestClient). They
cover the untrusted leaderboard **name-entry** path — acceptance/normalization,
rejection (blank, over-length, invisible-only, oversized), sanitization (control
chars, bidi overrides, zero-width, NUL), injection/XSS neutralization — plus
score/enum validation (including the per-difficulty score ceiling), GET
requirements (including case-insensitive difficulty/platform params), board
isolation, health, empty/tied/exact-boundary boards, field defaults, the
one-time destructive schema migration (`init_db()`), and the
StaticFiles-mounted-last route ordering invariant.

```bash
cd backend
.venv/bin/pip install -r requirements-dev.txt   # pytest + httpx (first run only)
.venv/bin/python -m pytest -q                    # 40 tests
```

Tests run against a throwaway DB via `HUNTER_DB_PATH` (and, for the
StaticFiles ordering test, a throwaway fixture dir via `HUNTER_DIST_DIR`), so
`leaderboard.db` and the real `frontend/dist/` are never touched.
`requirements-dev.txt` is dev-only — not installed in production.

### Testing (frontend)

Frontend tests live alongside the source they cover (`*.test.js` /
`*.test.jsx`), run with Vitest + jsdom + React Testing Library.

```bash
cd frontend
npm run test        # vitest run
npm run test:watch  # vitest (watch mode)
```

**On `main`, this reports 311 tests, all passing.** No tests are
deliberately red. `src/test/deviceStubs.js` provides `visibilitychange`,
`visualViewport`, and `screen.orientation` stubs.

**Limits:** jsdom has no layout engine, so the compact-layout tests prove
*which branch renders* at a given viewport, not that content fits. Clipping
is verified on a real device. The hot-loop optimizations are covered by
exact-equality equivalence tests against the original pure functions. See
LEARNINGS.md §10 for the fail-first and blind-spot history.

---

## Browser Support

| Browser | Support |
|---|---|
| Android Chrome | Primary target |
| Desktop Chrome | Full support |
| Desktop Firefox | Full support |
| iOS Safari | Supported with fullscreen fallback (orientation lock unavailable) |
| Other | Best effort |

Fullscreen API + `screen.orientation.lock()` not available on all iOS Safari
versions. Game runs without it — just not landscape-locked. No error shown.