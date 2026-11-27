/**
 * Pure geometry, state, and measurement math for entangled Bloch spheres.
 * A pair: sphere A shows (theta, phi) and sphere B always shows the antipode (pi - theta, phi + pi),
 * a singlet. A group: every sphere shows one shared state turned by its own fixed angle
 * (`entangledStates`), so no two point the same way and moving one moves them all.
 */

export interface BlochAngles {
  theta: number
  phi: number
}

export interface SphereGeometry {
  name: 'A' | 'B'
  cx: number
}

export interface BlochLayout {
  width: number
  height: number
  radius: number
  cy: number
  spheres: readonly [SphereGeometry, SphereGeometry]
  waveStart: number
  waveEnd: number
  labelZeroY: number
  labelOneY: number
  nameY: number
}

export interface ProjectedPoint {
  x: number
  y: number
}

export interface PointerSteerResult {
  theta: number
  phi: number
  swell: number
  pointerNear: boolean
}

export interface MeasurementOutcome {
  outA: 0 | 1
  outB: 0 | 1
  p0Percent: number
  collapsedTheta: number
}

export interface BlochReadout {
  a: string
  b: string
  p0Percent: number
  measured: boolean
}

export const INITIAL_BLOCH_STATE: Readonly<BlochAngles> = {
  theta: 0.9,
  phi: -0.6,
}

export const KEYBOARD_ROTATION_STEP = Math.PI / 12
export const POINTER_INFLUENCE_RADIUS = 180
export const WAVE_CYCLES = 5
export const WAVE_STEP_PX = 4
export const ELLIPSE_TILT = 0.28

const MIN_WIDTH = 240
const DEFAULT_HEIGHT = 120
const DESKTOP_HEIGHT_THRESHOLD = 110
const DESKTOP_RADIUS = 40
const COMPACT_RADIUS = 30
const SPHERE_EDGE_PADDING = 12
const WAVE_CLEARANCE = 6

export function computeBlochLayout(rawWidth: number, rawHeight: number): BlochLayout {
  const width = Math.max(MIN_WIDTH, rawWidth || 0)
  const height = rawHeight > 0 ? rawHeight : DEFAULT_HEIGHT
  const isDesktop = height >= DESKTOP_HEIGHT_THRESHOLD
  const radius = isDesktop ? DESKTOP_RADIUS : COMPACT_RADIUS
  // Keep vertical clearance between |0>, the sphere, |1>, and the A/B label in both 120px and 96px heights.
  const cy = isDesktop ? radius + 14 : radius + 11
  const cxA = radius + SPHERE_EDGE_PADDING
  const cxB = width - radius - SPHERE_EDGE_PADDING

  return {
    width,
    height,
    radius,
    cy,
    spheres: [
      { name: 'A', cx: cxA },
      { name: 'B', cx: cxB },
    ],
    waveStart: cxA + radius + WAVE_CLEARANCE,
    waveEnd: cxB - radius - WAVE_CLEARANCE,
    labelZeroY: cy - radius - 2,
    labelOneY: cy + radius + 10,
    nameY: height - 2,
  }
}

export function antipodeState(theta: number, phi: number): BlochAngles {
  return {
    theta: Math.PI - theta,
    phi: phi + Math.PI,
  }
}

/**
 * The states of a group of `count` entangled spheres. Sphere i is the shared state turned by
 * i / count of a full turn around the vertical axis, and every second sphere is flipped to the
 * other hemisphere, so neighbours point opposite ways. For two spheres this is the antipode pair.
 */
export function entangledStates(shared: BlochAngles, count: number): BlochAngles[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => ({
    theta: i % 2 ? Math.PI - shared.theta : shared.theta,
    phi: shared.phi + (i * Math.PI * 2) / count,
  }))
}

/** The shared state that makes sphere `index` of a group show `wanted`: the inverse of `entangledStates`. */
export function sharedStateFor(wanted: BlochAngles, index: number, count: number): BlochAngles {
  return {
    theta: index % 2 ? Math.PI - wanted.theta : wanted.theta,
    phi: wanted.phi - (index * Math.PI * 2) / count,
  }
}

export function projectBlochVector(
  cx: number,
  cy: number,
  radius: number,
  theta: number,
  phi: number,
): ProjectedPoint {
  const x = Math.sin(theta) * Math.cos(phi)
  const y = Math.sin(theta) * Math.sin(phi)
  const z = Math.cos(theta)
  return {
    x: cx + radius * x,
    y: cy + radius * ELLIPSE_TILT * y - radius * z,
  }
}

export function buildEntanglementWavePath(
  x0: number,
  x1: number,
  cy: number,
  swell: number,
  phase: number,
): string {
  const span = x1 - x0
  if (span <= 0) return ''

  const clampedSwell = Math.max(0, Math.min(1, swell))
  const amplitude = 3 + 9 * clampedSwell
  const k = (Math.PI * 2 * WAVE_CYCLES) / span

  let d = ''
  for (let x = x0; x <= x1; x += WAVE_STEP_PX) {
    const env = Math.sin(((x - x0) / span) * Math.PI)
    const y = cy + amplitude * env * Math.sin(k * x - phase)
    d += `${d ? ' L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return d
}

/** Length of a state vector drawn in a sphere of radius 40: its tip stays inside the outline. */
export const GROUP_VECTOR_LENGTH = 32

/** Where each sphere of a group draws its vector tip, around its own centre (0, 0). */
export function entangledTips(shared: BlochAngles, count: number): ProjectedPoint[] {
  return entangledStates(shared, count).map((s) => projectBlochVector(0, 0, GROUP_VECTOR_LENGTH, s.theta, s.phi))
}

/** One easing step of a shared state toward a target, turning the short way round. `ease` is the share closed. */
function easeState(current: BlochAngles, target: BlochAngles, ease: number): BlochAngles {
  return {
    theta: current.theta + (target.theta - current.theta) * ease,
    phi: current.phi + shortestAngleDelta(current.phi, target.phi) * ease,
  }
}

/** Left alone, the shared state turns once round the vertical axis in about ten seconds, nodding as it goes. */
const DRIFT_RAD_PER_SEC = 0.6
const NOD_RAD = 0.25
const NOD_RAD_PER_SEC = 0.5
const ARRIVED_RAD = 0.002

export interface GroupMotion {
  shared: BlochAngles
  /** Seconds the state has spent drifting; drives the nod. */
  clock: number
  /** Whether a steer has reached its target. True while drifting. */
  arrived: boolean
}

/**
 * Moves a group's shared state one frame of `dt` seconds: toward `steer` while a pointer holds it,
 * else drifting round with a slow nod about the resting tilt. `ease` is the share of a gap closed.
 * `still` is reduced motion: no drift, and a steer jumps instead of easing.
 */
export function turnGroup(
  shared: BlochAngles,
  clock: number,
  steer: BlochAngles | null,
  dt: number,
  ease: number,
  still: boolean,
): GroupMotion {
  if (steer) {
    const next = still ? steer : easeState(shared, steer, ease)
    const arrived =
      Math.abs(next.theta - steer.theta) < ARRIVED_RAD &&
      Math.abs(shortestAngleDelta(next.phi, steer.phi)) < ARRIVED_RAD
    return { shared: next, clock, arrived }
  }
  if (still) return { shared, clock, arrived: true }
  const rest = INITIAL_BLOCH_STATE.theta + NOD_RAD * Math.sin((clock + dt) * NOD_RAD_PER_SEC)
  return {
    shared: { theta: shared.theta + (rest - shared.theta) * ease, phi: shared.phi + dt * DRIFT_RAD_PER_SEC },
    clock: clock + dt,
    arrived: true,
  }
}

/** Shortest signed angle from `from` to `to` in [-pi, pi]. */
export function shortestAngleDelta(from: number, to: number): number {
  const tau = Math.PI * 2
  const wrapped = (((to - from + Math.PI) % tau) + tau) % tau - Math.PI
  return wrapped < -Math.PI ? wrapped + tau : wrapped
}

/**
 * Within this angle of |0⟩ or |1⟩ the vector reads as vertical and idle drift cannot be seen: the
 * tip moves by less than its own radius. Pointer steering lands in this band, not on the exact
 * pole, whenever the pointer leaves from within about a pixel of a sphere's centre.
 */
const POLE_CAPTURE_RAD = 0.1

/** Whether idle drift should ease this state back to the resting tilt instead of spinning it in place. */
export function isAtPole(theta: number): boolean {
  return theta <= POLE_CAPTURE_RAD || theta >= Math.PI - POLE_CAPTURE_RAD
}

/** How far from a sphere's centre, in radii, the pointer lays its vector over onto the far pole. */
const STEER_REACH_RADII = 2.2

/**
 * The state a sphere takes when the pointer sits (dx, dy) pixels from its centre: upright under the
 * pointer, leaning toward it as it moves away, fully over at `STEER_REACH_RADII` radii.
 */
export function pointerState(dx: number, dy: number, radius: number): BlochAngles {
  const reach = Math.min(1, Math.hypot(dx, dy) / (radius * STEER_REACH_RADII))
  return { theta: reach * Math.PI, phi: Math.atan2(dy, dx) }
}

export function steerFromPointer(
  pointerX: number,
  pointerY: number,
  layout: BlochLayout,
): PointerSteerResult {
  const [sphereA, sphereB] = layout.spheres
  const dA = Math.hypot(pointerX - sphereA.cx, pointerY - layout.cy)
  const dB = Math.hypot(pointerX - sphereB.cx, pointerY - layout.cy)
  const nearestDist = Math.min(dA, dB)
  const swell = Math.max(0, 1 - nearestDist / POINTER_INFLUENCE_RADIUS)
  const pointerNear = nearestDist < POINTER_INFLUENCE_RADIUS

  const nearA = dA < dB
  const targetSphere = nearA ? sphereA : sphereB
  const steered = pointerState(pointerX - targetSphere.cx, pointerY - layout.cy, layout.radius)
  // Steering sphere B sets the pair through its antipode.
  const { theta, phi } = nearA ? steered : antipodeState(steered.theta, steered.phi)

  return { theta, phi, swell, pointerNear }
}

export function measureSingletPair(theta: number, randomValue: number = Math.random()): MeasurementOutcome {
  // Half-angle identity cos^2(theta/2) = (1 + cos(theta)) / 2 is exact at 0, pi/2, and pi in IEEE-754.
  const p0 = Math.max(0, Math.min(1, (1 + Math.cos(theta)) / 2))
  const outA: 0 | 1 = randomValue < p0 ? 0 : 1
  const outB: 0 | 1 = outA === 0 ? 1 : 0
  return {
    outA,
    outB,
    p0Percent: Math.round(p0 * 100),
    collapsedTheta: outA === 1 ? Math.PI : 0,
  }
}

function formatStateExpansion(theta: number, phi: number): string {
  const a = Math.cos(theta / 2).toFixed(2)
  const magnitude = Math.sin(theta / 2)
  const real = Number((magnitude * Math.cos(phi)).toFixed(2))
  const imaginary = Number((magnitude * Math.sin(phi)).toFixed(2))

  if (imaginary === 0) {
    return `${a}|0⟩ ${real < 0 ? '-' : '+'} ${Math.abs(real).toFixed(2)}|1⟩`
  }
  if (real === 0) {
    return `${a}|0⟩ ${imaginary < 0 ? '-' : '+'} ${Math.abs(imaginary).toFixed(2)}i|1⟩`
  }
  return `${a}|0⟩ + (${real.toFixed(2)}${imaginary < 0 ? '-' : '+'}${Math.abs(imaginary).toFixed(2)}i)|1⟩`
}

export function formatBlochReadout(theta: number, phi: number, measured: boolean): BlochReadout {
  const partner = antipodeState(theta, phi)
  return {
    a: formatStateExpansion(theta, phi),
    b: formatStateExpansion(partner.theta, partner.phi),
    p0Percent: Math.round(Math.cos(theta / 2) ** 2 * 100),
    measured,
  }
}

export function formatMeasurementTally(pairs: number, outcome: MeasurementOutcome): string {
  const plural = pairs === 1 ? '' : 's'
  return `Pair ${pairs}: A |${outcome.outA}⟩, B |${outcome.outB}⟩ (P(A=0) was ${outcome.p0Percent}%). ${pairs} pair${plural} measured, opposite every time.`
}
