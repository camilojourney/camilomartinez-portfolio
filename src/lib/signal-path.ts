/**
 * Pure geometry for the Signal path in the home hero: a wave that runs through six stage nodes.
 * Nodes are measured from the DOM by the component; everything here takes plain values.
 * Units are CSS pixels and radians.
 */

export interface PathPoint {
  x: number
  y: number
}

/** Wave amplitude on a segment: at rest, next to a hovered node, next to the picked node. */
export const AMP_REST = 5
export const AMP_HOVER = AMP_REST + 2.5
export const AMP_PICKED = AMP_REST + 5
export const WAVE_SPEED_RAD_PER_SEC = 2.2

/**
 * How the wave answers a mouse. Each segment is treated as a string lying in the page and the mouse
 * as a finger in the same plane. The owner set these values on a tuning page (2026-11-27).
 */
/** How far to either side of a segment the mouse still grips it. */
export const TOUCH_REACH_PX = 245
/** Size of the vibration at full grip. */
const TOUCH_STRENGTH_PX = 14
/** Share of the mouse's distance the string bends toward it, and the most that distance counts for. */
const TOUCH_BEND = 1.35
const TOUCH_MAX_LIFT_PX = 30
/** Loops between the mouse and the nearer node, so waves shorten as the mouse nears a node. */
const TOUCH_LOOPS = 2
const TOUCH_MOST_LOOPS = 7 * TOUCH_LOOPS
/** Amplitude a gripped segment lends to the segments beside it, passed through the nodes. */
const NEIGHBOUR_SHARE_PX = 3.5
/** The still point keeps this far from either node, where the string cannot be pinned. */
const TOUCH_EDGE = 0.06
const GRIP_TOLERANCE = 0.002

/**
 * Share of the grip used where the path runs down the page. There the stage text starts 41px beside
 * the rail; at this share a held wave stays at least 5px clear of it. The owner approved it on 2026-12-03.
 */
export const DOWN_PAGE_GRIP = 0.65

/** A mouse or finger on one segment. */
export interface Touch {
  /** 0 is no hold; 1 is the mouse right on the segment. */
  grip: number
  /** Where along the segment the mouse is, 0 at its first node and 1 at its second. */
  at: number
  /** Signed distance of the mouse from the segment, on the side the wave's positive offset points. */
  lift: number
}

/** Amplitude eases by this share of the remaining distance per 60Hz frame. */
export const AMP_EASE_PER_FRAME = 0.14
const SETTLE_TOLERANCE_PX = 0.02
const SAMPLE_STEP_PX = 3
const PX_PER_CYCLE = 48
const MIN_CYCLES = 2

const fmt = (n: number) => n.toFixed(1)

/**
 * A node swells both segments it touches: segment i joins node i to node i + 1, so node k touches
 * k - 1 and k. A pick wins over a hover on a shared segment. Pass -1 for "none".
 */
export function segmentAmplitudeTargets(segmentCount: number, picked: number, hovered: number): number[] {
  const touches = (node: number, segment: number) => node >= 0 && (segment === node || segment === node - 1)
  return Array.from({ length: segmentCount }, (_, i) =>
    touches(picked, i) ? AMP_PICKED : touches(hovered, i) ? AMP_HOVER : AMP_REST,
  )
}

/** One easing step. `ease` is the share of the gap closed; `snap` jumps to the target (reduced motion). */
export function easeAmplitudes(
  current: readonly number[],
  target: readonly number[],
  ease: number,
  snap: boolean,
): { amps: number[]; settled: boolean } {
  const amps = current.map((a, i) => {
    const goal = target[i] ?? a
    return snap ? goal : a + (goal - a) * ease
  })
  const settled = amps.every((a, i) => Math.abs((target[i] ?? a) - a) <= SETTLE_TOLERANCE_PX)
  return { amps, settled }
}

/**
 * What a mouse or finger at `pointer` does to each segment: a touch for the segment it is beside and
 * within reach of, null for the rest. Works in any direction, like the wave itself. `strength` is the
 * share of the full grip it may take.
 */
export function touchTargets(points: readonly PathPoint[], pointer: PathPoint | null, strength = 1): (Touch | null)[] {
  return points.slice(0, -1).map((from, i) => {
    const to = points[i + 1]
    if (!pointer || !to) return null
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
    const ux = (to.x - from.x) / length
    const uy = (to.y - from.y) / length
    const along = (pointer.x - from.x) * ux + (pointer.y - from.y) * uy
    const lift = (pointer.y - from.y) * ux - (pointer.x - from.x) * uy
    const grip = strength * (1 - Math.abs(lift) / TOUCH_REACH_PX)
    return along < 0 || along > length || grip <= 0 ? null : { grip, at: along / length, lift }
  })
}

/**
 * One easing step of the touches. The grip eases by `ease`; where the mouse is follows twice as
 * fast, so the still point keeps up with it. A released segment keeps its shape and fades in place.
 */
export function easeTouches(
  current: readonly Touch[],
  target: readonly (Touch | null)[],
  ease: number,
  snap: boolean,
): { touches: Touch[]; settled: boolean } {
  const follow = Math.min(1, ease * 2)
  const touches = current.map((now, i) => {
    const goal = target[i]
    if (!goal) return { ...now, grip: snap ? 0 : now.grip * (1 - ease) }
    if (snap) return { ...goal }
    return {
      grip: now.grip + (goal.grip - now.grip) * ease,
      at: now.at + (goal.at - now.at) * follow,
      lift: now.lift + (goal.lift - now.lift) * follow,
    }
  })
  const settled = touches.every((now, i) => Math.abs((target[i]?.grip ?? 0) - now.grip) <= GRIP_TOLERANCE)
  return { touches, settled }
}

/**
 * A standing wave with a still point at `at`: the nearer `at` is to a node, the more and quicker
 * the loops. Blends the two whole loop counts either side, so moving the mouse never makes it jump.
 */
function standingWave(u: number, at: number, phase: number): number {
  const fewest = 2 * TOUCH_LOOPS
  const loops = Math.min(TOUCH_MOST_LOOPS, Math.max(fewest, TOUCH_LOOPS / Math.min(at, 1 - at)))
  const whole = Math.floor(loops)
  const mix = loops - whole
  const one = (n: number) =>
    (Math.sin(n * Math.PI * u) * Math.cos((n / fewest) * 2 * phase)) / Math.pow(n / fewest, 0.35)
  return (1 - mix) * one(whole) + mix * one(Math.min(TOUCH_MOST_LOOPS, whole + 1))
}

/** The string pulled to a point: straight from each node to the mouse. */
function bendToward(u: number, at: number, lift: number): number {
  const pull = Math.min(TOUCH_MAX_LIFT_PX, Math.max(-TOUCH_MAX_LIFT_PX, lift))
  return TOUCH_BEND * pull * (u < at ? u / at : (1 - u) / (1 - at))
}

/** Offset of a touched segment at `u`: the resting wave gives way to the touch as the grip firms. */
function touchedOffset(resting: number, touch: Touch, u: number, phase: number): number {
  if (touch.grip <= GRIP_TOLERANCE) return resting
  const at = Math.min(1 - TOUCH_EDGE, Math.max(TOUCH_EDGE, touch.at))
  const held = TOUCH_STRENGTH_PX * standingWave(u, at, phase) + bendToward(u, at, touch.lift)
  return (1 - touch.grip) * resting + touch.grip * held
}

/** The dashed rail: straight lines through the node centres. */
export function buildRailPath(points: readonly PathPoint[]): string {
  if (points.length < 2) return ''
  return points.map((p, i) => `${i ? 'L' : 'M'}${fmt(p.x)} ${fmt(p.y)}`).join(' ')
}

/**
 * The travelling wave. Each segment is one sinusoid whose envelope sin(pi * u) is zero at both ends,
 * so the line always passes exactly through every node centre. Works in any direction: the offset is
 * taken perpendicular to the segment. A segment the mouse grips vibrates in place instead and bends
 * toward it, and lends some amplitude to the segments beside it.
 */
export function buildSignalPath(
  points: readonly PathPoint[],
  amps: readonly number[],
  phase: number,
  touches: readonly Touch[] = [],
): string {
  if (points.length < 2) return ''
  const samples: string[] = []
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i]
    const to = points[i + 1]
    if (!from || !to) continue
    const amp = (amps[i] ?? 0) + lentAmplitude(touches, i)
    // Segment i > 0 starts on the node the previous segment ended on, so skip that duplicate sample.
    samples.push(...segmentSamples(from, to, amp, phase, touches[i]).slice(i === 0 ? 0 : 1))
  }
  return samples.map((xy, n) => `${n ? 'L' : 'M'}${xy}`).join(' ')
}

/** Amplitude the gripped segments either side lend to segment `i`. */
function lentAmplitude(touches: readonly Touch[], i: number): number {
  return NEIGHBOUR_SHARE_PX * Math.max(touches[i - 1]?.grip ?? 0, touches[i + 1]?.grip ?? 0)
}

/** One segment as "x y" samples, from its first node to its second inclusive. */
function segmentSamples(from: PathPoint, to: PathPoint, amp: number, phase: number, touch?: Touch): string[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const ux = (to.x - from.x) / length
  const uy = (to.y - from.y) / length
  const cycles = Math.max(MIN_CYCLES, Math.round(length / PX_PER_CYCLE))
  const steps = Math.max(1, Math.ceil(length / SAMPLE_STEP_PX))
  return Array.from({ length: steps + 1 }, (_, s) => {
    const u = s / steps
    const along = u * length
    const resting = amp * Math.sin(Math.PI * u) * Math.sin(u * cycles * 2 * Math.PI - phase)
    const offset = touch ? touchedOffset(resting, touch, u, phase) : resting
    return `${fmt(from.x + ux * along - uy * offset)} ${fmt(from.y + uy * along + ux * offset)}`
  })
}
