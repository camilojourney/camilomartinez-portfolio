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
export const AMP_REST = 3
export const AMP_HOVER = 5.5
export const AMP_PICKED = 8
export const WAVE_SPEED_RAD_PER_SEC = 2.2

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

/** The dashed rail: straight lines through the node centres. */
export function buildRailPath(points: readonly PathPoint[]): string {
  if (points.length < 2) return ''
  return points.map((p, i) => `${i ? 'L' : 'M'}${fmt(p.x)} ${fmt(p.y)}`).join(' ')
}

/**
 * The travelling wave. Each segment is one sinusoid whose envelope sin(pi * u) is zero at both ends,
 * so the line always passes exactly through every node centre. Works in any direction: the offset is
 * taken perpendicular to the segment.
 */
export function buildSignalPath(points: readonly PathPoint[], amps: readonly number[], phase: number): string {
  if (points.length < 2) return ''
  let d = ''
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i]
    const to = points[i + 1]
    if (!from || !to) continue
    const { x: x1, y: y1 } = from
    const { x: x2, y: y2 } = to
    const length = Math.hypot(x2 - x1, y2 - y1) || 1
    const ux = (x2 - x1) / length
    const uy = (y2 - y1) / length
    const cycles = Math.max(MIN_CYCLES, Math.round(length / PX_PER_CYCLE))
    const steps = Math.max(1, Math.ceil(length / SAMPLE_STEP_PX))
    // Segment i > 0 starts on the node the previous segment ended on, so skip that duplicate sample.
    for (let s = i === 0 ? 0 : 1; s <= steps; s += 1) {
      const u = s / steps
      const along = u * length
      const offset = (amps[i] ?? 0) * Math.sin(Math.PI * u) * Math.sin(u * cycles * 2 * Math.PI - phase)
      d += `${d ? 'L' : 'M'}${fmt(x1 + ux * along - uy * offset)} ${fmt(y1 + uy * along + ux * offset)} `
    }
  }
  return d.trimEnd()
}
