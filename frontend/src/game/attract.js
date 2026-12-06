// attract.js (game/) — autonomous "attract mode" simulation math. Pure JS, no
// React, no rendering, no sound, no score. Powers the decorative start-screen
// background only.
//
// The fish reuse the exact game Boids math (updateSchool from boids.js) and flee
// from the autonomous shark as their "predator". The only new behaviour here is
// the shark's own AI: seek the nearest fish blended with a wandering heading, and
// "catch" on proximity — a caught fish is RESPAWNED elsewhere (never removed, no
// score). Everything is confined to the visible viewport (no extended world, no
// camera) so world coords == screen coords.

import { updateSchool, initFish } from './boids.js'
import {
  ATTRACT_SHARK_SPEED,
  ATTRACT_CATCH_RADIUS,
  ATTRACT_WANDER_WEIGHT,
  ATTRACT_WANDER_TURN,
  ATTRACT_MAX_TURN,
  ATTRACT_FISH_COUNT,
  SHARK_MOUTH_OFFSET,
  INITIAL_VELOCITY_RANGE,
  FLEE_RADIUS,
} from '../constants/boids.js'

// Spawn the autonomous shark at viewport center, with a random wander heading.
export function initAttractShark(world) {
  return {
    x: world.width / 2,
    y: world.height / 2,
    vx: 0,
    vy: 0,
    angle: 0,
    wander: Math.random() * Math.PI * 2,
  }
}

// The school reuses the game's spawn helper (clustered near center). Callers
// pass the platform's count (AttractBackground does); the default is only a
// fallback for standalone use, since this module stays pure and never reads
// navigator itself.
export function initAttractFish(world, count = ATTRACT_FISH_COUNT.desktop) {
  return initFish(count, world)
}

// Wrap an angle into (-PI, PI] so turn deltas always take the short way round.
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// One AI step for the shark. Picks a DESIRED direction (toward the nearest fish,
// blended with a slowly-drifting wander heading so motion looks organic rather
// than robotic), then turns the shark's heading toward it by at most
// ATTRACT_MAX_TURN per frame and advances at constant ATTRACT_SHARK_SPEED along
// that heading, clamped inside the viewport. The turn limit is what makes it
// smooth: without it the heading snapped to a fresh direction every frame
// (jittery; see constants/boids.js). `shark.angle` IS the heading, so a retarget
// or wander wobble can only bend the path gradually. Returns a NEW shark object
// (no mutation). `dt` is the frame-normalized delta; turn and wander scale with
// it so smoothness doesn't depend on frame rate.
export function updateAttractShark(shark, fish, world, dt = 1) {
  // Nearest fish (squared distance; no sqrt needed for the comparison).
  let target = null
  let best = Infinity
  for (const f of fish) {
    const dx = f.x - shark.x
    const dy = f.y - shark.y
    const d2 = dx * dx + dy * dy
    if (d2 < best) {
      best = d2
      target = f
    }
  }

  // Seek direction (unit vector toward the target).
  let sx = 0
  let sy = 0
  if (target) {
    const d = Math.hypot(target.x - shark.x, target.y - shark.y) || 1
    sx = (target.x - shark.x) / d
    sy = (target.y - shark.y) / d
  }

  // Wander: a slow random-walk drift (small step), blended with seek. With no
  // fish, seek is zero and the desired direction is just the wander heading.
  const wander = shark.wander + (Math.random() * 2 - 1) * ATTRACT_WANDER_TURN * dt
  const desired = Math.atan2(
    sy + Math.sin(wander) * ATTRACT_WANDER_WEIGHT,
    sx + Math.cos(wander) * ATTRACT_WANDER_WEIGHT,
  )

  // Turn toward the desired direction, at most ATTRACT_MAX_TURN per frame, the
  // short way round (wrapAngle) so the +/-PI seam never causes a full spin.
  const maxStep = ATTRACT_MAX_TURN * dt
  const turn = Math.max(-maxStep, Math.min(maxStep, wrapAngle(desired - shark.angle)))
  const angle = wrapAngle(shark.angle + turn)

  // Constant speed along the heading (so the angle is always well defined and
  // there's no "nearly still" case to guard).
  const vx = Math.cos(angle) * ATTRACT_SHARK_SPEED
  const vy = Math.sin(angle) * ATTRACT_SHARK_SPEED

  // Confine to the viewport (soft clamp at the edges).
  const x = Math.max(0, Math.min(world.width, shark.x + vx * dt))
  const y = Math.max(0, Math.min(world.height, shark.y + vy * dt))

  return { x, y, vx, vy, angle, wander }
}

// Respawn a single fish somewhere on screen, outside the shark's flee range so it
// is not caught again on the next frame. Small randomized velocity.
function respawnFish(world, shark) {
  let x = 0
  let y = 0
  for (let tries = 0; tries < 12; tries++) {
    x = Math.random() * world.width
    y = Math.random() * world.height
    if (Math.hypot(x - shark.x, y - shark.y) >= FLEE_RADIUS) break
  }
  return {
    x,
    y,
    vx: (Math.random() * 2 - 1) * INITIAL_VELOCITY_RANGE,
    vy: (Math.random() * 2 - 1) * INITIAL_VELOCITY_RANGE,
  }
}

// Replace any fish within catch range of the shark's mouth with a respawned one.
// Returns the same array reference when nothing was caught (cheap no-op frames).
export function catchAndRespawn(fish, shark, world) {
  const mx = shark.x + Math.cos(shark.angle) * SHARK_MOUTH_OFFSET
  const my = shark.y + Math.sin(shark.angle) * SHARK_MOUTH_OFFSET
  const r2 = ATTRACT_CATCH_RADIUS * ATTRACT_CATCH_RADIUS
  let caught = false
  const next = fish.map((f) => {
    const dx = f.x - mx
    const dy = f.y - my
    if (dx * dx + dy * dy < r2) {
      caught = true
      return respawnFish(world, shark)
    }
    return f
  })
  return caught ? next : fish
}

// Advance the whole attract simulation one tick (shark AI -> fish flock/flee ->
// catch/respawn). Returns the new { fish, shark } state. Pure: no mutation.
export function stepAttract(fish, shark, world, dt = 1) {
  const nextShark = updateAttractShark(shark, fish, world, dt)
  const nextFish = catchAndRespawn(updateSchool(fish, nextShark, world, dt), nextShark, world)
  return { fish: nextFish, shark: nextShark }
}
