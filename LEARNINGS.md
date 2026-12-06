# LEARNINGS.md — Hunter

> The hard problems hit while building Hunter, what actually caused them, how
> they were fixed, and what generalizes. Written for interview prep: each
> entry is a self-contained story you can tell in about two minutes.
>
> IDs like **B1**, **O10**, **A2** refer to the Session 19 mobile audit in
> ROADMAP.md. Commit hashes point to the full write-up (`git show <hash>`).
> Current rules live in CLAUDE.md, SPEC.md, and DESIGN.md. This file holds the
> *why* and the history.

---

## The project in 30 seconds

Hunter is a browser predator game where the opponent is the **Boids flocking
algorithm**. There's no scripted AI: a school of 50–70 fish follows four local
rules (separation, alignment, cohesion, flee), and evasive group behavior
emerges. You steer a shark for 60 seconds and try to catch as many as you can.

- **Frontend:** React 18 + Vite for UI shells, with the simulation on a raw
  HTML Canvas at 60 fps. Tailwind 4. It's an installable PWA (`vite-plugin-pwa`).
- **Backend:** FastAPI + SQLite serving both the static build and a
  leaderboard API, self-hosted on a Raspberry Pi behind a Cloudflare Tunnel.
- **Scale of the effort:** 26 build sessions pairing with an AI coding agent
  (Claude Code). There are **311 frontend + 40 backend tests**, and the mobile
  work was verified on a real Samsung S23 FE.

## Question → story index

| If they ask about… | Tell |
|---|---|
| A hard bug | [3.1 Stale closure corrupted personal bests](#31-a-stale-closure-wrote-scores-into-the-wrong-difficulty) |
| A time you were wrong | [4.1 The round-clock audit got it backwards](#41-the-round-clock-my-audit-was-wrong-and-the-real-bug-was-the-opposite) |
| Performance | [7.2 Frame cap without losing time](#72-capping-at-60-fps-without-losing-time), [7.3 Double-buffer vs in-place](#73-gc-churn-double-buffer-vs-in-place-and-why-theyre-not-interchangeable) |
| A trade-off | [6.5 Offline submit: block, don't queue](#65-offline-score-submission-block-dont-queue) |
| Cutting scope | [11.1 The glow toggle that did nothing](#111-the-glow-toggle-that-did-nothing) |
| Testing | [10.2 Tests that pass while asserting the wrong thing](#102-tests-that-stay-green-while-asserting-the-wrong-thing) |
| Security | [8.1 Untrusted names on a public endpoint](#81-untrusted-input-on-a-public-unauthenticated-endpoint) |
| Race conditions / async | [3.2 Late rejection clobbers a successful retry](#32-a-late-rejection-clobbered-a-successful-retry) |
| Systems thinking / emergence | [2.4 The difficulty knob was backwards](#24-the-difficulty-knob-was-wired-backwards), [2.5 Fish escaping the world](#25-fish-escaping-the-world-a-force-balance-bug) |
| Caching | [6.2 The index.html trap](#62-indexhtml-is-the-deploy-breaking-cache-decision) |

---

## 1. Architecture decisions

### 1.1 Keep React out of the game loop

- **Problem:** 60 fps with 50–70 agents, an O(n²) neighbor pass, particles,
  and a camera. If any of that lived in React state, every frame would be a
  re-render.
- **Decision:** a hard **React/Canvas boundary**. React renders the
  `<canvas>` once and hands it off. The loop (`useGameLoop.js`, rAF) reads
  input from refs, updates the simulation, and draws without touching React
  state. Score and timer live in refs and sync to React state only on
  meaningful events: each catch, and once per second for the timer.
- **Takeaway:** use the framework for what it's good at (UI shells) and get
  it out of the way of the hot path. "Never `setState` inside rAF" became a
  written convention in CONTRIBUTING.md.

### 1.2 One service, one origin

- **Decision:** FastAPI serves both `/api/*` and the built frontend from
  the same process and origin. That means no CORS config, no Nginx, and no
  separate host.
- **Gotcha:** `app.mount("/", StaticFiles(...))` **must be registered
  last**. Mount it first and the catch-all swallows `/api/*` and returns 404s.
  This is now pinned by a backend test that asserts the route ordering.
- **Takeaway:** catch-all routes are order-sensitive in most frameworks.
  Encode the invariant in a test, not just a comment.

### 1.3 Every magic number in one file

- All Boids and gameplay tuning lives in `constants/boids.js`. Each value is
  mirrored in GDD.md's tuning table, and each change is committed with a
  `tune:` prefix and a reason.
- **Why it mattered:** an emergent system gets tuned by playtesting dozens of
  times (§2.6). One file plus one table plus commit history makes every
  retune reviewable and reversible.

---

## 2. Simulation and game feel

### 2.1 Frame-rate independence and HiDPI

- **Problem:** motion was tied to the frame count, and the canvas looked
  blurry on HiDPI screens.
- **Fix (`27b09bb`):** the loop passes two deltas. **`dt`** is
  frame-normalized (~1.0 at 60 Hz, capped at 3) and scales all motion.
  **`dtSeconds`** is wall-clock time and drives only the round timer.
  The canvas backing store is sized at CSS px × `devicePixelRatio`, with the
  context scaled so **all simulation and catch math stays in CSS pixels**.
- **Takeaway:** keep "how far things move" and "how much time passed"
  separate. That split came back twice later (§4.1, §7.2).

### 2.2 Spawn kills

- All fish spawn at world center, and so does the shark. The player could
  score before the school had moved.
- **Fix:** a 2-second `GRACE_PERIOD` with catches disabled, so the school
  scatters first.

### 2.3 "Catches are missing." It wasn't the bug everyone suspected.

- **Symptom:** the shark visibly overlapped fish without catching them.
- **Suspected:** a DPR/coordinate mismatch between drawing and hit testing.
- **Actual (`b908a7e`):** an audit showed catch math was purely CSS-pixel
  world space, so there was no coordinate bug. The real cause was
  **tunnelling**. The shark (3.8 px/frame) and a fleeing fish (4.0) close at
  up to **7.8 px/frame**, almost the whole 8 px hitbox. A fish could jump
  past the mouth between two frames. Raising `HITBOX_RADIUS` from 8 to 12
  fixed it.
- **Takeaway:** check the exotic theory, then do the arithmetic on the
  boring one. Discrete collision checks need `radius > per-frame closing
  speed`.

### 2.4 The difficulty knob was wired backwards

- **Original design:** difficulty = shark speed (Easy 4.0 / Normal 3.8 /
  Hardcore 3.6).
- **Problem:** in an emergent system, a faster predator doesn't make the game
  easier. A faster shark triggers flee earlier and harder, so the school
  scatters wider and gets harder to catch. The control was fighting itself.
- **Fix (`e106bcf`):** keep shark speed constant (3.8) and **scale the
  prey's intelligence** with per-mode `FLEE_WEIGHT` and `FLEE_RADIUS`, plus
  an inverse fish count (Easy 70 calmer fish, Hardcore 50 explosive ones).
- **Takeaway:** in complex systems the intuitive lever often has the opposite
  effect. Find the parameter that actually controls the property you care
  about.

### 2.5 Fish escaping the world: a force-balance bug

- **Symptom (Session 22, on-device):** on Hardcore, a fish pinned against a
  wall by sustained predator pressure could leave the world entirely.
- **Root cause:** flee is a **constant-strength** force anywhere inside its
  radius, while edge repulsion **ramps linearly** from 0 to its peak at the
  wall. Edge repulsion can only win if its *peak* exceeds the worst-case flee
  weight. The old peak (3.0) was below Hardcore's flee (4.0). A simulation
  of the worst case put a fish at **x = −55**, 55 px past the wall.
- **Fix (`3efc101`), defense in depth:**
  1. Retune: `EDGE_REPULSION_WEIGHT` 3.0 → 6.0 and radius 120 → 140,
     verified by simulation (straight wall and corner), not by feel.
  2. A hard positional clamp in `updateFish()` as a backstop, mirroring the
     predator's.
  3. An **invariant test**: edge weight must exceed worst-case flee weight
     with margin, so a future retune fails fast in CI instead of on a phone.
- **Hidden lesson:** all 34 existing boids tests passed against the buggy
  tuning. They placed fish at exact world center, where symmetric edge
  forces cancel to zero, so the edges were never exercised.

### 2.6 Tuning an emergent system

Post-playtest changes, roughly in order:

- World size 2.5×2.0 → 1.6×1.4 → **1.3×1.2** viewport, because too much
  off-screen territory made fish impossible to find.
- Cohesion 1.0 → 1.4 → **1.1**: too weak and the school never regrouped,
  too strong and it was easy to herd once learned.
- A weak **anchor** force (center pull) was added at 0.05 so fish couldn't
  hide in corners forever, then cut to **0.02** because the school clumped
  unnaturally.
- Each change went through a headless sim check (0 fish out of bounds, 0
  pinned to walls) before playtesting.

**Takeaway:** emergent behavior can't be specified, only tuned. Make tuning
cheap (§1.3) and verify each change with a measurable check.

### 2.7 The screensaver shark that shook: no inertia, and measuring before fixing

- **Symptom (from the device):** a human-driven shark looked smooth, but the
  autonomous screensaver shark "violently shook up and down".
- **Cause:** `updateAttractShark` chose a fresh direction every frame and set
  the shark's angle straight from it, so nothing limited how fast it could
  turn. Three inputs fed that: a white-noise wander (±0.25 rad every frame),
  re-picking the nearest fish every frame (it flipped ~1.3×/s), and steering
  at fleeing fish that outrun it (4.0 vs 3.2 px/frame) from close range.
  A finger doesn't do any of that, because its path is smooth.
- **Measured first** (headless, real modules, 60 fps, 70 fish, 90 s):
  consecutive turns **reversed direction 42%** of the time (human-style path:
  0%), the worst 1% of frames turned **35°** in one frame (human: 5.5°), and
  5% of frames turned over 10°. Removing only the wander halved the average
  jitter but left 46° snaps from target flipping, so wander was not the only
  cause and a one-line tweak would have been the wrong fix.
- **Fix:** keep `angle` as the heading and cap its turn at `ATTRACT_MAX_TURN`
  (0.06 rad/frame), make the wander a slow drift (0.03 rad/frame step, weight
  0.45 → 0.3), and scale both by `dt`. Result: mean turn 3.9° → 1.2°/frame
  (human 0.9°), worst 1% 35° → 3.4°, reversals 42% → 3%, no frame over 10°.
  The cap hides target flipping on its own, so sticky-target logic and wall
  steering (the shark sat on an edge 0.03% of the time) were left out.
- **Trade-off, accepted:** it can no longer snap onto a fish, so it catches
  roughly a quarter fewer (about 43–51 per 90 s, was 59–70). A larger wander
  step brought the zig-zag back (reversals 8–19%), so don't raise it.
- **Test:** a seeded 2400-frame full simulation asserts the heading never turns
  faster than the cap and that reversals stay under 10%. With the old steering
  swapped back in, it and four unit tests fail (§10.3).

---

## 3. React state and async correctness

### 3.1 A stale closure wrote scores into the wrong difficulty

- **Symptom:** a personal best could be read from, and **written to**, the
  wrong difficulty's slot. This was silent data corruption.
- **Root cause (`3efc101`):** `endGame()` was called from `onFrameUpdate`, a
  `useCallback` whose dependencies never changed identity. It was memoized
  **once**, so `endGame` permanently closed over the `difficulty` from App's
  **first render**. Switching difficulty and playing still used the original
  value.
- **Fix:** lock the round's difficulty into a ref at `startGame()` (the same
  pattern already used for the flee settings) and read the ref in
  `endGame()`.
- **Test lesson:** unit tests of `isNewPersonalBest()` with correct inputs
  could never catch this. The bug was at the **closure boundary**. The
  regression test renders App, switches difficulty, plays, and forces the
  round to end through the dev-only `window.__hunter` hook. It was confirmed
  to fail without the fix.
- **Takeaway:** anything a long-lived callback needs "at the time of the
  event" belongs in a ref, or the callback has to be recreated when it
  changes. Test at the boundary where the bug lives.

### 3.2 A late rejection clobbered a successful retry

- **Symptom:** after reconnecting, the End screen still said "Couldn't load
  scores", even though the network was fine.
- **Root cause (`3efc101`):** a fetch started while offline can stay pending
  for a long time before it rejects. On reconnect, the retry succeeded
  **first**, and then the old request's rejection arrived and overwrote the
  status with `error`.
- **Fix:** a **request-id guard** in `loadPreview()`. Each call increments a
  ref, and a response whose id is no longer current is ignored.
- **Test:** manually ordered promise resolution (offline request rejects
  *after* the reconnect request resolves), confirmed failing without the
  guard.
- **Takeaway:** "last request wins" isn't automatic. Any UI that can re-fetch
  needs out-of-order protection.

### 3.3 The game loop survived the end of the game

- Fish kept animating behind the End screen (`d04c12f`). A rAF callback that
  was already mid-update would draw and **re-schedule itself** after
  `stop()`.
- **Fix:** bail out before drawing or re-scheduling if the loop was stopped
  during the update, and hide the canvas outside gameplay.

### 3.4 The Leaderboard button that did nothing

- It rendered and accepted clicks with no errors, and nothing happened. The
  first guesses were z-index and `pointer-events`.
- **Actual (`9846e3e`):** its handler was a leftover stub,
  `onLeaderboard={() => {}} // not in v1`.
- **Takeaway:** read the handler before debugging the CSS.

---

## 4. Mobile lifecycle and input

### 4.1 The round clock: my audit was wrong, and the real bug was the opposite

- **First claim (audit B8):** backgrounding the app freezes the 60-second
  clock, giving players a free pause on a competitive leaderboard.
- **Correction (A1), from re-reading the code:** `dtSeconds` was uncapped
  wall-clock time. rAF stops while hidden, so the first frame after
  returning carries the **entire hidden duration**. There was no free pause.
- **The real bug (A2):** a 30-second interruption (a call, the notification
  shade) charged the player 30 seconds of round time on the first frame
  back. If it outlasted the remaining time, **the End screen appeared before
  a single frame of gameplay**. It was also asymmetric: `dt` was capped at 3,
  so the world advanced 3 frames while the clock advanced 30 seconds.
- **Fix (`82fd1f2`):**
  1. **Primary:** pause on `visibilitychange → hidden`, so a large gap never
     reaches the loop.
  2. **Backstop:** clamp `dtSeconds` to 0.25 s per frame, so no single frame
     can eat a meaningful part of the round even if the pause path is
     missed.
- **Takeaway:** be willing to publish a correction to your own analysis.
  Also, "honest wall-clock" isn't automatically "fair". Decide what the
  player should be charged for.

### 4.2 Pausing when fullscreen isn't a signal

- **Problem:** pausing was entirely driven by `fullscreenchange`. In an
  installed PWA the app may already be "fullscreen", and the Android back
  gesture can background it **without** firing that event, so the round is
  lost with no pause.
- **Fix:** a second, independent pause path on `visibilitychange`.
  `pauseGame()` is idempotent (it acts only while `playing`), so whichever
  path fires first wins. Verified on the device in standalone mode.
- **Rejected:** a `history.pushState`/`popstate` back-guard. A back gesture
  that *closes* the PWA can't be intercepted by `popstate` either, so it
  would have added a second mechanism with the same partial coverage.

### 4.3 Phantom joystick input after an interruption

- The joystick vector was cleared only on `touchend`/`touchcancel`. An
  interrupted drag (a call, an app switch) doesn't always deliver either, so
  on return **the shark swam by itself** toward a stale heading.
- **Fix (B8):** also clear input on `visibilitychange` (hidden) and window
  `blur`.
- **Takeaway:** on mobile, the "end" event of a gesture isn't guaranteed.
  Reset input state on lifecycle events too.

### 4.4 The joystick vs Android gesture navigation

- The joystick's activation circle reached within **20 px** of the left and
  bottom edges. Android claims roughly a 20–24 dp strip there for back and
  home gestures.
- **Fix (B9):** `JOYSTICK_MARGIN` 40 → 48, which gives 28 px of clearance.
  Safe-area insets are added **on top of** the margin, never instead of it.
- **Test lesson:** the existing joystick tests computed their expected
  coordinates from the **same constants** the code used, so changing the
  margin moved code and expectations together and the tests protected
  nothing. The new test checks against an **independently derived** 24 px
  threshold.

### 4.5 Orientation lock leak

- `screen.orientation.lock('landscape')` had no matching `unlock()`. Chrome
  usually releases the lock when fullscreen ends, but that isn't guaranteed,
  and in standalone mode the lock could pin the start screen and leaderboard
  to landscape.
- **Fix (B11):** unlock in `exit()`, guarded the same way as the lock call.
  In the same spirit, the PWA manifest uses `orientation: 'any'`, not
  `'landscape'`, because a manifest lock applies to every screen, not just
  gameplay.

### 4.6 Screensaver mode: an explicit flag, not derived from fullscreen

- **Tempting design:** hide the start-screen UI whenever `isFullscreen` is
  true. It needs no new state and looks like it tracks the browser exactly.
- **Why it's wrong:** `quitGame()` calls `exit()` without awaiting it, and Play
  had put the document into fullscreen, so returning to the menu would render
  the start screen *UI-less* until the exit completed, and permanently if the
  browser refused it. Fullscreen is also not the same thing as the mode:
  iPhone Safari has no Fullscreen API, and desktop can refuse the request.
- **Fix:** an explicit `screensaver` boolean set only by its button. It is
  cleared by the `fullscreenchange` exit event (real-fullscreen Esc and Android
  back, since **the browser consumes Esc itself and the page never sees the
  keydown**), by a `keydown` Escape listener for the windowed fallback, by a tap
  on touch, and by any screen change.
- **Click-through (found in review, not by the tests):** the touch exit first
  fired on `pointerdown`. React swaps the UI back in synchronously, and a tap's
  `click` is hit-tested after the finger lifts, so tapping where Play would
  reappear exited **and started a round**, and tapping where the screensaver
  button had been re-entered the mode. Exit on `click` instead, so the layer
  consumes the tap's own click. A Playwright tap on the *exact* spot of each
  reappearing control caught it; taps on empty space (what the first pass used)
  could not.
- **Related:** `enter()` also locks landscape, which on the start screen is the
  B11 leak in reverse, so it gained a `{ lockOrientation: false }` option.
  `AttractBackground` is deliberately *not* gated on the flag; remounting it
  would reseed the fish and visibly jump.

---

## 5. Layout on a 393 px-tall screen

### 5.1 "Play Again" was clipped, on exactly the runs players care about

- **Problem (B1):** in landscape (851 × 393), the End screen's content
  measured about **580 px**. The screen was `justify-center` inside
  `overflow: hidden`, so the overflow was cut evenly from the top and bottom,
  and the bottom 95 px landed right on the Play Again / Menu row.
- **It was worst on the best runs:** a qualifying score adds the name input
  and the "New personal best!" line, another 114 px.
- **Made worse by Tailwind:** `sm:text-5xl` is a **width** breakpoint. A
  landscape phone is 851 px wide, so it got the *larger* type.
- **Fix (`b4e9693`):**
  - A shared `useCompactViewport()` hook (height < 500 px).
  - A real compact **design variant**: heading shrinks, preview 5 → 3 rows,
    input and button side by side, actions on one row. Worst case went from
    ≈616 px to ≈328 px.
  - A scroll-container fallback as a safety net (centers when content fits,
    scrolls when it doesn't).
  - The Leaderboard overlay scrolls only its list, so Close is always
    reachable.
- **Takeaway:** use a height budget, not a feeling. Write down the pixel math
  per element. On wide, short screens, reflow horizontally instead of only
  shrinking.

### 5.2 `viewport-fit=cover` is a promise

- `viewport-fit=cover` was set, but `env(safe-area-inset-*)` was used
  **nowhere**. Corner buttons sat inside the rounded-corner arc and the
  cutout, and the minimap sat in the gesture bar.
- **Fix (B3):** `--safe-*` custom properties (0 px on devices without
  insets) added to every corner-anchored control, and composed into the
  joystick's actual **touch geometry**, not just its visuals.

### 5.3 Accessibility: don't block pinch-zoom

- The viewport meta had `maximum-scale=1, user-scalable=no` to stop gameplay
  zoom. That's a **WCAG 1.4.4** failure on the text screens, and it was
  redundant because `touch-action: none` on the canvas already handles
  gameplay.
- **Fix (B13):** remove it and verify on the device that gameplay is still
  gesture-free.

---

## 6. PWA and offline

### 6.1 "It's installed on my phone" isn't the same as "it's a PWA"

- The audit's first finding was that **there was no manifest and no service
  worker** (`/manifest.json` and `/sw.js` both returned 404). The home-screen
  icon was Chrome's generic "Add to Home screen" shortcut, which opens a
  normal tab with a URL bar. That URL bar also made the layout bugs worse.
- **Fix (`488b23f`):** generate both with `vite-plugin-pwa` (`generateSW`),
  with no hand-written service worker code.

### 6.2 `index.html` is the deploy-breaking cache decision

- Vite content-hashes `/assets/*`, so those are safe to cache forever. But
  **`index.html` keeps the same URL on every deploy** and is the only thing
  pointing at the new hashes. Cache it first and every installed user stays
  on their first build forever.
- **Fix:** `NetworkFirst` for navigations, and `index.html` excluded from the
  precache.
- **The trap:** `vite-plugin-pwa` defaults `navigateFallback` to
  `index.html`, which registers its own precache-bound route **ahead of**
  custom `runtimeCaching` rules. That silently defeated NetworkFirst, even
  though the config looked correct. The fix was `navigateFallback: null`,
  and it was **found by reading the generated `sw.js`**, not by trusting the
  config.
- **Takeaway:** for generated artifacts, inspect the output, not just the
  input. Re-check after plugin upgrades.

### 6.3 A stale API response is a correctness bug, not a cosmetic one

- The submit prompt uses `qualifies()`, which compares the score to the
  **10th-place score** in the fetched board. A cached board fails both ways:
  it offers submission for a score that no longer ranks, or it hides it for
  one that does.
- **Decision:** `/api/*` is **NetworkOnly**, always.

### 6.4 Range requests and silent audio

- Chrome's media pipeline can request audio with a `Range` header. Workbox's
  default precache returns a plain `200` to a request expecting
  `206 Partial Content`, which can fail. The symptom is **silent audio, only
  in the installed app**, which is easy to miss in browser-tab testing.
- **Fix:** keep the four MP3s out of the precache and route them through a
  `CacheFirst` rule with `rangeRequests: true`. The trade-off is that the
  one-shot SFX cache on first play, not at install.

### 6.5 Offline score submission: block, don't queue

- **Before:** offline, the leaderboard fetch failed, the UI fell back to
  "personal best → show the name input", the player typed a name, the POST
  failed, and **the score was lost**. That's effort plus loss, the worst of
  both.
- **Options weighed:** queue the submission for later, or block it.
- **Decision: block.** Qualification needs a live board. Queuing means
  either prompting for a name on every offline round (most of which won't
  qualify) or checking qualification at flush time (submitting something the
  player was never shown as qualifying). Offline now shows one plain message
  and makes no POST. The personal-best celebration still works because it's
  local.
- **Takeaway:** a clear "not available right now" beats a clever system that
  lies to the user. Write down the rejected option and why.

---

## 7. Performance on a 120 Hz phone

### 7.1 Clamp the device pixel ratio

- At DPR 2.75 the S23 FE canvas was **2340 × 1081**, about 2.5 M pixels
  cleared and redrawn every frame, for flat fills and 1.5 px strokes.
- **Fix (O8):** `MAX_DEVICE_PIXEL_RATIO = 2` → 1702 × 786, **about 47% fewer
  pixels**, with no visible quality change. It affects only the backing
  store, never hit-test math.

### 7.2 Capping at 60 fps without losing time

- rAF fires at the native refresh rate (120 Hz), so the O(n²) boids pass and
  full repaint ran twice as often as needed. That cost heat and battery for
  no gameplay benefit.
- **Naive cap:** skip frames under 16.6 ms. But if you reset the timestamp on
  a skipped frame, **you drop time**, and the round runs long on 120 Hz.
- **Fix (O10, `2e7637d`):** advance `lastRef` **only on processed frames**,
  so a skipped frame's time carries into the next processed frame's
  `dt`/`dtSeconds`. In a 2-second simulation, 120 Hz delivered ~121 updates
  vs ~122 at native 60 Hz (was ~240), with identical total time and motion.
  A unit test simulates both rates and compares them.

### 7.3 GC churn: double-buffer vs in-place, and why they're not interchangeable

- The hot loop allocated a new fish array, a new object per fish, a new
  predator, new particles, and a `{x, y}` per draw call: roughly **20–30 k
  short-lived objects per second**. That's fine on desktop and causes
  periodic GC jank on a phone.
- **Fix (O11):** keep the pure functions (the unit tests depend on them) and
  add buffer-reusing `*Into`/`*InPlace` variants used only by the hot path.
- **The subtle part, choosing the pattern:**
  - **Boids must double-buffer.** Each fish's forces read the *whole* school
    as this tick's snapshot. Writing fish *i* back in place before fish
    *i+1…n* read it would make later fish react to already-moved neighbors,
    an order-dependent simulation bug.
  - **The predator can mutate in place.** There's exactly one, and nothing
    later in the tick reads a stale copy of it.
- **Takeaway:** in-place mutation is safe only if nothing else in the same
  tick reads the pre-mutation value. A test that runs the mutated function
  *alone* can't catch a read-order bug.

### 7.4 Proving an optimization changed nothing

- For a refactor of the hot path, "tests still pass" is weak evidence.
- **Equivalence proofs:** run the original pure function and the optimized
  variant side by side for **500 ticks** of scripted, varying input (and a
  full particle lifespan), and assert **exact** equality at every checkpoint,
  with no tolerance.

### 7.5 What we deliberately didn't optimize

- The six per-force temporary `{x, y}` vectors inside `updateFish` are
  probably the largest remaining allocation source. They were **left alone on
  purpose**: there was no observed symptom and no profile pointing at them,
  and fixing them means rewriting several independently tested pure
  functions. That's recorded as a decision in ROADMAP O11, not left as a
  silent gap.
- **Takeaway:** optimize against a symptom. Say explicitly what you chose not
  to do.

### 7.6 Duplication over coupling

- The start screen's decorative Boids simulation (`AttractBackground`) needed
  the same DPR clamp and frame cap. The frame-skip logic was **copied, not
  extracted** into a shared helper.
- **Why:** the attract loop is intentionally isolated from the real game's
  loop, state, and camera, so a bug in a decorative background can never leak
  into a scored round. A few duplicated lines are cheaper than that coupling.
- **Takeaway:** DRY is a heuristic. Isolating failure domains can matter more.

---

## 8. Backend and security on a public, unauthenticated endpoint

### 8.1 Untrusted input on a public, unauthenticated endpoint

`POST /api/leaderboard` takes a player name from anyone.

- **SQL injection:** every query is parameterized. A test stores
  `'; DROP TABLE …` literally.
- **XSS:** React escapes on render (no `dangerouslySetInnerHTML`). That's
  the real boundary, and server-side cleaning is defense in depth.
- **Unicode abuse (`bf454ae`):** `clean_name()` NFC-normalizes and strips
  control characters, **bidi overrides** (U+202E can visually reverse
  neighboring text on a leaderboard), zero-width characters, and BOM, then
  collapses whitespace. Length (1–20) is enforced **after** cleaning, so an
  invisible-only name is rejected. A 200-char raw ceiling rejects oversized
  payloads first.

### 8.2 Plausibility checks and their honest limits

- **Bug found by the test audit (`5ed5b67`):** one global score cap of 70
  allowed impossible scores on Normal (60 fish) and Hardcore (50). The cap is
  now **per difficulty**, enforced by a model validator that runs after
  `difficulty` is parsed, so field order in the request body doesn't matter.
- **Also found:** `GET ?difficulty=EASY` returned 400 while POST
  lowercased its input. Both are normalized now.
- **Honest limit (A5):** the score is a client-asserted integer. Anyone with
  `curl` can post a believable score under the ceiling. Nothing short of server-side round
  validation fixes that, and at this scale it's a conscious trade-off,
  written down so it's a decision and not an oversight.

### 8.3 Rate limiting behind a tunnel

- An in-app per-IP limiter would be **wrong**: behind Cloudflare Tunnel,
  `request.client.host` is the tunnel, so every player shares one IP.
- **Recommendation:** a Cloudflare WAF rate-limit rule at the edge, which
  sees the real client IP. It isn't implemented yet. Submits are opt-in and
  capped at 10 per board, so the impact is low.

### 8.4 Fairness, and data that questioned the premise

- Scores are split into **six boards** (3 difficulties × desktop/mobile).
  Comparing Easy 34 with Hardcore 8 means nothing, and desktop was assumed to
  be harder.
- The platform column was added with a **destructive migration** that wiped
  old scores. That was acceptable because the data wasn't critical and old
  rows had no knowable platform.
- **Later, live data (A4)** showed mobile *outscoring* desktop on every
  difficulty. That contradicts the stated reason for the split, and it argued
  *against* a proposed mobile hitbox boost. The sample is small, but it's
  worth knowing your premise can be tested.

---

## 9. Audio

- **Round 1, synthesized with Tone.js:** a ~68 Hz sub-bass ambient drone,
  **inaudible on phone speakers**, which can't reproduce it.
- **Round 2:** a ~420 Hz tremolo "burble". It was audible, but on device
  it sounded **haunting**.
- **Round 3:** a ~700 Hz triangle shimmer with a slow breathe.
- **Final:** replaced Tone.js entirely with four real MP3s (184 KB total).
  That was simpler, sounded better, and removed a dependency.
- **Autoplay policy:** audio can't start before a user gesture, so the first
  interaction anywhere unlocks it. The ambient loop never restarts between
  start, play, and pause. Only game-over stops it.
- **Takeaway:** test sound on the target speaker. Procedural generation
  wasn't worth it next to a handful of small assets.

---

## 10. Testing strategy

### 10.1 From zero tests to 351

- For the first 16 sessions **there were no tests at all**. The first suite
  (`bf454ae`, Session 17) targeted the riskiest surface, untrusted
  leaderboard names.
- Session 18 added Vitest + jsdom + Testing Library and **extracted game
  logic out of component closures** (`stepPredator`, `resolveCatches`,
  `qualifies`, `isNewPersonalBest`, `formatTime`) into pure modules so it
  could be unit tested. That audit found two real backend bugs (§8.2).

### 10.2 Tests that stay green while asserting the wrong thing

The mobile audit's most useful section (A13) listed tests that would **keep
passing through a bug or a fix**:

- `"caps dt at 3 after a long stall"` read only `dt` from the mock call and
  **never asserted `dtSeconds`**, the exact value that destroyed rounds
  (§4.1). The green check implied stalls were handled.
- Joystick tests derived expectations from the same constants as the code
  (§4.4), so they gave zero protection for the property that mattered.
- `qualifies()` unit tests are pure and correct, and they can never detect a
  *stale* board being passed in (§6.3). Freshness is a property of the
  caller.
- Screensaver mode's "does not lock landscape" test (Session 27) first
  asserted inside `waitFor`, which passes on its **first synchronous check**,
  before `enter()` had reached the lock call that runs after an awaited
  `requestFullscreen`. Removing the fix left it green. Mutating the code under
  test and watching the test go red is what caught it (§10.3); the fix flushes
  microtasks before asserting.

### 10.3 Fail-first: write the red test before the fix

- Session 20 shipped **three intentionally failing tests** for two known
  bugs (the `dtSeconds` clamp and the joystick margin), each confirmed
  against real measured values.
- Session 23's fixes turned them green **because the code changed, not
  because the assertion did**.
- **Takeaway:** a test written after the fix never demonstrated the bug.
  Tighten blind-spot tests *before* fixing.

### 10.4 Know what your test environment can't see

- jsdom has **no layout engine** (`getBoundingClientRect` returns zeros).
  Layout tests can only prove *which branch rendered* (compact or not), never
  that content fits. Clipping fixes were verified on the S23 FE.
- Integration-level bugs (§3.1) were tested through a dev-only
  `window.__hunter` hook that exposes game refs. It's gated behind
  `import.meta.env.DEV`, so it never ships.

---

## 11. Product judgement and process

### 11.1 The glow toggle that did nothing

- **Symptom:** a settings toggle for a glow on fleeing fish "did nothing".
  Three sessions of fixes went into it.
- **Causes found (`4e82e36`):** the gating logic was correct. But (1) the
  setting was **snapshotted** at game start instead of read live, and (2) the
  glow was an 8 px **teal blur around a teal fish**, nearly invisible in
  motion. Part of the "bug" was **perceptual, not logical**.
- **Fixes:** a single-source `settings.js` read live by every consumer, and a
  pale-cyan halo (`#9BF6FF`) that contrasts with the body.
- **Then the scope call (`49babb9`):** remove the toggle entirely and keep
  the glow always on. It had cost more debug time than the option was worth.
- **Takeaway:** when something "does nothing", check whether a human can
  actually *see* the difference before re-checking the code. Know when to
  cut a feature.

### 11.2 Audit first, with confidence labels

- Before any mobile fixes, a **report-only audit** (Session 19) produced 42
  findings plus 15 addendum items. Each was tagged **[code]** (confirmed by
  reading source) or **[device]** (a hypothesis that needs the real phone).
- Fixes then shipped in **phases**: tests → PWA → lifecycle → layout →
  performance. Each phase was device-verified and followed by a docs-sync
  commit.
- **Takeaway:** separating diagnosis from treatment, and labeling how sure
  you are, kept the fix work focused and made the one wrong claim (§4.1) easy
  to correct.

### 11.3 Ops lessons on a self-hosted Pi

- **`frontend/dist/` is production.** FastAPI serves it directly, so
  `rm -rf dist` takes the site down instantly. Rebuild in place.
- `sudo systemctl status` prompted for a password despite the sudoers entry
  and cost time in two sessions. The fix was to stop fighting it and verify
  with `ss -tlnp`, `pgrep`, and `/api/health` instead.
- Several Pi services share the machine, so dev-server cleanup kills only
  specific PIDs, never a broad sweep.

### 11.4 Working with an AI pair across 26 sessions

- **CLAUDE.md as durable memory.** Guardrails were added as the project
  learned: never remove `dist/`, StaticFiles mounted last, the two allocation
  patterns (§7.3), don't re-add `user-scalable=no`, the sudo workaround. Each
  one states the rule *and* the reason, so a fresh session doesn't "simplify"
  it away.
- **Scope discipline.** Each session had an explicit brief, and anything
  noticed but out of scope was written down as open rather than silently
  fixed or silently dropped.
- **Docs sync after every phase.** Every fix commit was followed by one that
  updated SPEC, GDD, CLAUDE, and ROADMAP to the new commit, so the docs never
  described a previous version of the code.

---

## Patterns worth reusing

| Pattern | Where it came from |
|---|---|
| Separate "motion delta" from "clock delta", and clamp each for its own reason | §2.1, §4.1 |
| Long-lived callbacks read event-time values from refs | §3.1 |
| Request-id guard on any re-fetchable UI state | §3.2 |
| Primary fix + defensive backstop + invariant test | §2.5, §4.1 |
| Independent thresholds in tests, not the code's own constants | §4.4 |
| Pure function for tests + `*Into` variant for the hot path + equivalence proof | §7.3, §7.4 |
| Double-buffer when anything reads a whole-collection snapshot | §7.3 |
| Frame cap that carries skipped time forward | §7.2 |
| Height budget in pixels per element before changing layout | §5.1 |
| Inspect generated output (`sw.js`), not just config | §6.2 |
| Block, don't fake, when the truth isn't available offline | §6.5 |
| Write down "won't do" as a decision | §7.5, §8.2 |
