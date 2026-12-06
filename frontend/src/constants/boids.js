// boids.js — ALL tuning parameters for Hunter.
//
// This is the single source of truth for every magic number in the game.
// Values mirror the "Difficulty Parameters" table in GDD.md exactly.
// When a value changes here, update the matching row in GDD.md and commit
// with a `tune:` prefix (see CONTRIBUTING.md "Tuning Discipline").
//
// Never hardcode any of these values inline anywhere else in the codebase.

// --- Fish counts (determined once at game start by difficulty, no respawning) ---
// Device-based split (30 mobile / 50 desktop) removed — the landscape lock makes
// mobile equivalent to desktop. Count now scales inversely with difficulty.
export const FISH_COUNT = {
  easy: 70, // more targets, calmer fish
  normal: 60,
  hardcore: 50, // fewer fish, explosive scatter
}

// --- Speeds (px/frame) ---
export const FISH_BASE_SPEED = 2.5
export const FISH_FLEE_SPEED = 4.0 // at predator contact
export const SHARK_SPEED = 3.8 // px/frame — constant across all difficulty modes

// Difficulty scales FISH intelligence, not shark speed (see GDD.md "Difficulty
// Modes"). Each mode overrides the school's flee force/range for the game; the
// shark always moves at SHARK_SPEED. Normal mirrors the FLEE_WEIGHT/FLEE_RADIUS
// defaults below.
export const DIFFICULTY_SETTINGS = {
  easy: { FLEE_WEIGHT: 2.5, FLEE_RADIUS: 90 }, // react less, scatter less — forgiving
  normal: { FLEE_WEIGHT: 3.0, FLEE_RADIUS: 100 }, // default behavior
  hardcore: { FLEE_WEIGHT: 4.0, FLEE_RADIUS: 120 }, // notice earlier, scatter explosively
}
export const DEFAULT_DIFFICULTY = 'normal'

// --- Flee (predator avoidance) ---
export const FLEE_RADIUS = 100 // px — fish notice predator within this
export const FLEE_WEIGHT = 3.0 // dominates all other forces

// --- Separation (avoid crowding) ---
export const SEPARATION_RADIUS = 25 // px
export const SEPARATION_WEIGHT = 1.5

// --- Alignment (match heading of neighbors) ---
export const ALIGNMENT_RADIUS = 60 // px
export const ALIGNMENT_WEIGHT = 1.0

// --- Cohesion (drift toward group center) ---
export const COHESION_RADIUS = 100 // px
export const COHESION_WEIGHT = 1.1 // reduced from 1.4 — school was too tight, easy to herd

// --- Anchor (weak constant pull toward world center; applied every frame) ---
export const ANCHOR_WEIGHT = 0.02 // very subtle — was 0.05, too strong (school clumped)

// --- Edge repulsion (turn away from world boundary) ---
// Session 22 (Bug 3): fish could be pushed off-screen under sustained flee
// pressure at a wall/corner, worst on Hardcore. Flee is a CONSTANT-strength
// force within FLEE_RADIUS (doesn't ramp with distance), while edge
// repulsion ramps linearly from 0 (at EDGE_REPULSION_RADIUS) up to
// EDGE_REPULSION_WEIGHT (at the wall) — so it can only reliably turn a fish
// around before it reaches the wall if EDGE_REPULSION_WEIGHT exceeds the
// worst-case FLEE_WEIGHT (4.0, Hardcore) with real margin for inertia and
// the smaller flocking forces. 3.0/120 did not (verified by simulation —
// see ROADMAP.md Session 22); 6.0/140 holds with margin to spare in both a
// straight-wall and a cornered worst case. A hard positional clamp in
// updateFish() backstops this regardless of tuning correctness.
export const EDGE_REPULSION_RADIUS = 140 // px from world boundary — start turning earlier
export const EDGE_REPULSION_WEIGHT = 6.0 // avoid walls aggressively (compensates weaker anchor)

// --- Catch detection ---
// Coordinates are all CSS-pixel world space (no DPR factor anywhere in the
// catch check), so the hitbox is honest. Raised 8 → 12: at 60Hz the mouth and a
// fleeing fish close at up to ~7.8px/frame, so an 8px radius could tunnel past a
// visually-overlapping fish in a single frame. 12px restores reliable catches.
export const HITBOX_RADIUS = 12 // px — fish catch detection

// --- Mobile input: fixed virtual joystick, bottom-left (see GDD "Controls").
//     Direction + speed both come from stick displacement. ---
export const SHARK_OFFSET_MOBILE = 80 // px above touch point (legacy; pre-joystick)
export const JOYSTICK_RADIUS = 60 // px — max knob displacement from base center (= full speed)
// 48 (was 40, originally 20): activation circle (JOYSTICK_BASE_X/Y - JOYSTICK_ACTIVATE_RADIUS)
// must clear Android's ~20-24dp gesture-nav edge exclusion (ROADMAP.md B9) with
// a small buffer — 48 gives 28px, a small tuning shift rather than a relocation.
export const JOYSTICK_MARGIN = 48 // px — gap from left/bottom edge to the base ring
// Base center offset from the left edge / bottom edge. Renderer and useInput
// both derive the center from these, so they can never drift apart.
export const JOYSTICK_BASE_X = JOYSTICK_MARGIN + JOYSTICK_RADIUS // px from left edge to center
export const JOYSTICK_BASE_Y = JOYSTICK_MARGIN + JOYSTICK_RADIUS // px from bottom edge to center
export const JOYSTICK_ACTIVATE_RADIUS = 80 // px — touch within this of base center grabs the stick
export const JOYSTICK_KNOB_RADIUS = 20 // px — drawn knob radius

// --- World sizing (× device viewport, fixed at game start) ---
export const WORLD_WIDTH_MULTIPLIER = 1.3
export const WORLD_HEIGHT_MULTIPLIER = 1.2

// --- Timing ---
export const GAME_DURATION = 60 // seconds
export const LOW_TIME_THRESHOLD = 10 // seconds — timer turns red

// --- Performance (Session 25 / ROADMAP.md O8, O10) ---
// The game is flat fills and 1.5px strokes, not fine detail — a DPR above 2
// buys negligible visual quality for a large pixel-count cost. 2 (down from
// an unclamped ~2.75 on the S23 FE) cuts backing-store pixel count by ~47%.
export const MAX_DEVICE_PIXEL_RATIO = 2
// Frame rate cap for the game loop (useGameLoop.js). Uncapped rAF runs the
// O(n^2) boids pass and full-canvas repaint at the display's native refresh
// rate (up to 120Hz on the S23 FE) for no gameplay benefit — dt is already
// frame-normalized, so motion is correct at any rate. Named so raising it
// (e.g. to 120 for a future high-refresh preference) is a one-line change.
export const TARGET_FPS = 60

// --- Derived helpers (not tuning values; convenience only) ---
export const INITIAL_VELOCITY_RANGE = 1.5 // ±px/frame randomised spawn velocity

// --- Geometry / feel constants (not in the GDD tuning table, but kept here so
//     nothing is hardcoded inline; see CONTRIBUTING.md). ---
// Distance from shark center to its mouth/front tip (= half the body length).
// Drives both the catch point and the sprite scale in renderer.drawShark, so the
// visual front tip always sits exactly on the catch point. Raised 16 -> 28: the
// sprite scales 28/16 = 1.75x, giving a ~56px-long body (was ~32px).
export const SHARK_MOUTH_OFFSET = 28 // px
// Screen shake on catch (GDD.md "On Catch": 3 frames, 4px offset).
export const SHAKE_FRAMES = 3
export const SHAKE_OFFSET = 4 // px
// Minimum predator speed before its facing angle updates (prevents jitter at rest).
export const ROTATION_VELOCITY_THRESHOLD = 0.1 // px/frame
// Minimap width as a fraction of viewport width (GDD.md: ~15%).
export const MINIMAP_VIEWPORT_FRACTION = 0.15
// Catch detection is disabled for this long at game start so the school can
// scatter from the shared center spawn before the player can score (GDD.md).
export const GRACE_PERIOD = 2000 // ms

// --- Attract mode (decorative start-screen simulation) ----------------------
// A self-contained, autonomous Boids demo that runs behind the start screen.
// Deliberately SEPARATE from DIFFICULTY_SETTINGS / FISH_COUNT so rebalancing the
// real game never touches the idle background by accident. Not a real round: no
// score, no timer, no leaderboard, no sound. The autonomous shark seeks the
// nearest fish with a wander blend; caught fish respawn (nothing is removed).
// Per-platform (the real game's FISH_COUNT is per-difficulty only). The scene is
// confined to the visible viewport, so a fixed 40 looked sparse on a large
// desktop monitor. "mobile" = touch device, via utils/platform.js getPlatform().
export const ATTRACT_FISH_COUNT = { mobile: 50, desktop: 70 }
export const ATTRACT_SHARK_SPEED = 3.2 // px/frame — brisk but calmer than the game's 3.8
export const ATTRACT_CATCH_RADIUS = 20 // px — mouth-to-fish distance that triggers a respawn
export const ATTRACT_WANDER_WEIGHT = 0.3 // blend of slow wander vs. seek-nearest (0 = pure seek)
// Smoothness (screensaver jitter fix). The shark used to snap to a brand-new
// direction every frame: 0.25 rad/frame of white-noise wander plus a re-pick of
// the nearest fish each frame, so 42% of its turns reversed direction frame to
// frame (it looked like violent up/down shaking). Now the wander only DRIFTS
// slowly, and the shark's heading itself can turn at most ATTRACT_MAX_TURN per
// frame, so it arcs through turns like a finger-led shark. Measured at 60 fps,
// 70 fish: mean heading change 3.9 -> 1.2 deg/frame (human-style path: 0.9),
// reversals 42% -> 3%, at ~43-51 catches per 90 s (was ~59-70).
export const ATTRACT_WANDER_TURN = 0.03 // rad/frame — max drift of the wander heading (slow curl)
export const ATTRACT_MAX_TURN = 0.06 // rad/frame (~3.4 deg, ~206 deg/s) — max shark heading change

// --- Screensaver mode (start screen, UI hidden) ------------------------------
// Idle time with no mouse movement before the pointer is hidden, so a desktop
// screensaver isn't marred by a stationary cursor. Any movement shows it again.
export const SCREENSAVER_CURSOR_IDLE_MS = 3000
