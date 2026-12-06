// attract.test.js — Area B of the Session 17 audit. Pure math, no DOM/canvas.
//
// The shark's heading is turn-rate limited (ATTRACT_MAX_TURN) so it glides
// instead of snapping to a new direction every frame (the screensaver "violent
// shaking" bug). The "updateAttractShark — smoothness" block pins that down,
// including a seeded full-simulation guard on the property that actually
// mattered: how often consecutive turns reverse direction.

import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  initAttractShark,
  initAttractFish,
  updateAttractShark,
  catchAndRespawn,
  stepAttract,
} from './attract.js'
import {
  ATTRACT_FISH_COUNT,
  ATTRACT_CATCH_RADIUS,
  ATTRACT_MAX_TURN,
  ATTRACT_SHARK_SPEED,
  ATTRACT_WANDER_TURN,
  FLEE_RADIUS,
} from '../constants/boids.js'

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a))
// Small deterministic PRNG (mulberry32) so the simulation guard is reproducible.
function seeded(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('initAttractShark', () => {
  it('spawns at world center with zero velocity and a wander angle in [0, 2*PI)', () => {
    const world = { width: 800, height: 600 }
    const shark = initAttractShark(world)
    expect(shark.x).toBe(400)
    expect(shark.y).toBe(300)
    expect(shark.vx).toBe(0)
    expect(shark.vy).toBe(0)
    expect(shark.wander).toBeGreaterThanOrEqual(0)
    expect(shark.wander).toBeLessThan(Math.PI * 2)
  })
})

describe('initAttractFish', () => {
  const world = { width: 800, height: 600 }

  it('defaults to the desktop ATTRACT_FISH_COUNT', () => {
    expect(initAttractFish(world)).toHaveLength(ATTRACT_FISH_COUNT.desktop)
  })

  it('honors an explicit count override', () => {
    expect(initAttractFish(world, 7)).toHaveLength(7)
  })
})

describe('updateAttractShark', () => {
  const world = { width: 2000, height: 2000 }

  it('seeks the nearest of several fish (deterministic wander via mocked Math.random)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5) // wander turn delta = 0
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 0, wander: 0 }
    const near = { x: 1010, y: 1000 } // 10px away
    const far = { x: 1000, y: 0 } // 1000px away
    const result = updateAttractShark(shark, [near, far], world, 1)
    expect(result.vx).toBeGreaterThan(0) // moves toward the near fish (+x)
    expect(result.x).toBeGreaterThan(shark.x)
  })

  it('stays within the viewport bounds when driven toward an edge', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const shark = { x: 5, y: 5, vx: 0, vy: 0, angle: 0, wander: Math.PI } // wander points -x
    const result = updateAttractShark(shark, [], world, 5) // large dt to overshoot
    expect(result.x).toBeGreaterThanOrEqual(0)
    expect(result.y).toBeGreaterThanOrEqual(0)
    expect(result.x).toBeLessThanOrEqual(world.width)
    expect(result.y).toBeLessThanOrEqual(world.height)
  })

  it('still moves via pure wander when there are no fish', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 0, wander: 0 }
    const result = updateAttractShark(shark, [], world, 1)
    expect(Math.hypot(result.vx, result.vy)).toBeGreaterThan(0)
  })

  it('returns a new object and does not mutate the input', () => {
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 0, wander: 0 }
    const snapshot = { ...shark }
    const result = updateAttractShark(shark, [], world, 1)
    expect(result).not.toBe(shark)
    expect(shark).toEqual(snapshot)
  })
})

describe('updateAttractShark — smoothness (turn-rate limit)', () => {
  const world = { width: 2000, height: 2000 }
  const still = () => vi.spyOn(Math, 'random').mockReturnValue(0.5) // wander delta = 0

  it('turns by at most ATTRACT_MAX_TURN toward a target directly behind, instead of snapping', () => {
    still()
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 0, wander: 0 }
    const behind = { x: 900, y: 1000 } // the opposite way: desired heading ~PI
    const result = updateAttractShark(shark, [behind], world, 1)
    expect(Math.abs(wrapA(result.angle - shark.angle))).toBeCloseTo(ATTRACT_MAX_TURN, 6)
    // The old behavior snapped to ~PI in one frame; this must be nowhere near.
    expect(Math.abs(result.angle)).toBeLessThan(0.5)
  })

  it('scales the turn limit with dt (frame-rate independent)', () => {
    still()
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 0, wander: 0 }
    const behind = { x: 900, y: 1000 }
    const one = updateAttractShark(shark, [behind], world, 1)
    const two = updateAttractShark(shark, [behind], world, 2)
    expect(Math.abs(two.angle)).toBeCloseTo(2 * Math.abs(one.angle), 6)
  })

  it('takes the short way across the +/-PI seam (no full spin)', () => {
    still()
    // Heading just under +PI; target direction just past -PI: ~0.1 rad apart.
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: Math.PI - 0.05, wander: 0 }
    const target = { x: 1000 - 100 * Math.cos(0.05), y: 1000 - 100 * Math.sin(0.05) } // bearing -PI+0.05
    const result = updateAttractShark(shark, [target], world, 1)
    expect(Math.abs(wrapA(result.angle - shark.angle))).toBeLessThanOrEqual(ATTRACT_MAX_TURN + 1e-9)
    // ...and it moved TOWARD the seam target, not the long way round.
    expect(Math.abs(wrapA(result.angle - (-Math.PI + 0.05)))).toBeLessThan(
      Math.abs(wrapA(shark.angle - (-Math.PI + 0.05))),
    )
  })

  it('keeps constant speed and a velocity consistent with its heading', () => {
    still()
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 1, wander: 0.5 }
    for (const fish of [[], [{ x: 1500, y: 700 }], [{ x: 990, y: 1000 }]]) {
      const r = updateAttractShark(shark, fish, world, 1)
      expect(Math.hypot(r.vx, r.vy)).toBeCloseTo(ATTRACT_SHARK_SPEED, 6)
      expect(r.vx).toBeCloseTo(Math.cos(r.angle) * ATTRACT_SHARK_SPEED, 6)
      expect(r.vy).toBeCloseTo(Math.sin(r.angle) * ATTRACT_SHARK_SPEED, 6)
    }
  })

  it('keeps its angle normalized to (-PI, PI]', () => {
    still()
    let shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 3.1, wander: 3.1 }
    for (let i = 0; i < 200; i++) {
      shark = updateAttractShark(shark, [{ x: 500, y: 1500 }], world, 1)
      expect(shark.angle).toBeGreaterThan(-Math.PI - 1e-9)
      expect(shark.angle).toBeLessThanOrEqual(Math.PI + 1e-9)
    }
  })

  it('drifts the wander heading by at most ATTRACT_WANDER_TURN per frame (and scales with dt)', () => {
    const shark = { x: 1000, y: 1000, vx: 0, vy: 0, angle: 0, wander: 1 }
    vi.spyOn(Math, 'random').mockReturnValue(1) // max positive step
    expect(updateAttractShark(shark, [], world, 1).wander).toBeCloseTo(1 + ATTRACT_WANDER_TURN, 9)
    expect(updateAttractShark(shark, [], world, 2).wander).toBeCloseTo(1 + 2 * ATTRACT_WANDER_TURN, 9)
    vi.spyOn(Math, 'random').mockReturnValue(0) // max negative step
    expect(updateAttractShark(shark, [], world, 1).wander).toBeCloseTo(1 - ATTRACT_WANDER_TURN, 9)
  })

  // The regression that matters: over a long, real simulation (targets flipping,
  // fish fleeing and respawning, real wander noise) the heading must never jump
  // more than the turn limit, and consecutive turns must rarely reverse. The old
  // snap-to-direction steering reversed ~42% of the time and turned >30 deg in a
  // single frame at the 99th percentile.
  it('never turns faster than the limit and rarely reverses direction over a full simulation', () => {
    vi.spyOn(Math, 'random').mockImplementation(seeded(12345))
    const sim = { width: 1280, height: 800 }
    let fish = initAttractFish(sim, ATTRACT_FISH_COUNT.desktop)
    let shark = initAttractShark(sim)
    const deltas = []
    let prev = shark.angle
    for (let i = 0; i < 2400; i++) {
      const next = stepAttract(fish, shark, sim, 1)
      fish = next.fish
      shark = next.shark
      deltas.push(wrapA(shark.angle - prev))
      prev = shark.angle
    }
    expect(Math.max(...deltas.map(Math.abs))).toBeLessThanOrEqual(ATTRACT_MAX_TURN + 1e-9)

    const big = deltas.map((d) => Math.abs(d) > (1 * Math.PI) / 180)
    let pairs = 0
    let reversals = 0
    for (let i = 1; i < deltas.length; i++) {
      if (big[i] && big[i - 1]) {
        pairs++
        if (Math.sign(deltas[i]) !== Math.sign(deltas[i - 1])) reversals++
      }
    }
    expect(pairs).toBeGreaterThan(200) // the shark is actually turning, not just driving straight
    expect(reversals / pairs).toBeLessThan(0.1) // old steering: ~0.42; smooth: ~0.03
  })
})

describe('catchAndRespawn', () => {
  const world = { width: 2000, height: 2000 }

  it('replaces a fish at the mouth point (nose side) with a respawned one', () => {
    const shark = { x: 1000, y: 1000, angle: 0 } // facing +x
    const mouthX = shark.x + 28 // SHARK_MOUTH_OFFSET
    const caughtFish = { x: mouthX, y: shark.y, vx: 0, vy: 0 }
    const fish = [caughtFish]
    const result = catchAndRespawn(fish, shark, world)
    expect(result).not.toBe(fish) // a catch happened -> new array reference
    expect(result[0]).not.toBe(caughtFish) // the caught fish object was replaced
  })

  it('does NOT catch a fish on the tail side, opposite the mouth', () => {
    const shark = { x: 1000, y: 1000, angle: 0 } // facing +x, mouth is at +x
    const tailFish = { x: shark.x - 28, y: shark.y, vx: 0, vy: 0 } // behind the shark
    const fish = [tailFish]
    const result = catchAndRespawn(fish, shark, world)
    expect(result).toBe(fish) // same-reference no-op: nothing was caught
    expect(result[0]).toEqual(tailFish) // untouched — still the same fish
  })

  it('returns the SAME array reference when nothing is caught (cheap no-op frame)', () => {
    const shark = { x: 1000, y: 1000, angle: 0 }
    const fish = [{ x: 0, y: 0, vx: 0, vy: 0 }]
    const result = catchAndRespawn(fish, shark, world)
    expect(result).toBe(fish)
  })

  it('respawns a caught fish outside FLEE_RADIUS of the shark', () => {
    const shark = { x: 1000, y: 1000, angle: 0 }
    const mouthX = shark.x + 28
    const caughtFish = { x: mouthX, y: shark.y, vx: 0, vy: 0 }
    const result = catchAndRespawn([caughtFish], shark, world)
    const respawned = result[0]
    const dist = Math.hypot(respawned.x - shark.x, respawned.y - shark.y)
    expect(dist).toBeGreaterThanOrEqual(FLEE_RADIUS)
  })

  it('catch radius is respected: a fish just outside ATTRACT_CATCH_RADIUS is not caught', () => {
    const shark = { x: 1000, y: 1000, angle: 0 }
    const mouthX = shark.x + 28
    const justOutside = { x: mouthX + ATTRACT_CATCH_RADIUS + 1, y: shark.y, vx: 0, vy: 0 }
    const result = catchAndRespawn([justOutside], shark, world)
    expect(result).toEqual([justOutside])
  })
})

describe('stepAttract', () => {
  const world = { width: 2000, height: 2000 }

  it('conserves fish count (respawn, never remove) and returns {fish, shark}', () => {
    const fish = initAttractFish(world, 10)
    const shark = initAttractShark(world)
    const result = stepAttract(fish, shark, world, 1)
    expect(result.fish).toHaveLength(10)
    expect(result.shark).toBeTruthy()
    expect(typeof result.shark.x).toBe('number')
  })
})
