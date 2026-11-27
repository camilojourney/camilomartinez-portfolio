import { describe, expect, it } from 'vitest'
import {
  AMP_HOVER,
  AMP_PICKED,
  AMP_REST,
  buildRailPath,
  buildSignalPath,
  easeAmplitudes,
  segmentAmplitudeTargets,
  type PathPoint,
} from '@/lib/signal-path'

/** Reads back the "M x y L x y ..." strings the builders return. */
function parse(d: string): PathPoint[] {
  return d
    .split(/[ML]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [x = Number.NaN, y = Number.NaN] = part.split(' ').map(Number)
      return { x, y }
    })
}

const HORIZONTAL: PathPoint[] = [0, 100, 200, 300, 400, 500].map((x) => ({ x, y: 20 }))
const VERTICAL: PathPoint[] = [0, 64, 128, 192, 256, 320].map((y) => ({ x: 22, y }))

describe('segmentAmplitudeTargets', () => {
  it('rests every segment when nothing is picked or hovered', () => {
    expect(segmentAmplitudeTargets(5, -1, -1)).toEqual([AMP_REST, AMP_REST, AMP_REST, AMP_REST, AMP_REST])
  })

  it('swells the two segments that meet at the picked node', () => {
    expect(segmentAmplitudeTargets(5, 2, -1)).toEqual([AMP_REST, AMP_PICKED, AMP_PICKED, AMP_REST, AMP_REST])
  })

  it('swells only one segment at the first and last node, which have one neighbour', () => {
    expect(segmentAmplitudeTargets(5, 0, -1)).toEqual([AMP_PICKED, AMP_REST, AMP_REST, AMP_REST, AMP_REST])
    expect(segmentAmplitudeTargets(5, 5, -1)).toEqual([AMP_REST, AMP_REST, AMP_REST, AMP_REST, AMP_PICKED])
  })

  it('lets the pick win over a hover on a shared segment and keeps the hover elsewhere', () => {
    expect(segmentAmplitudeTargets(5, 2, 3)).toEqual([AMP_REST, AMP_PICKED, AMP_PICKED, AMP_HOVER, AMP_REST])
  })
})

describe('easeAmplitudes', () => {
  it('moves part of the way to the target and reports it is not settled', () => {
    const { amps, settled } = easeAmplitudes([3], [8], 0.5, false)
    expect(amps[0]).toBeCloseTo(5.5, 6)
    expect(settled).toBe(false)
  })

  it('jumps straight to the target when motion is reduced', () => {
    const { amps, settled } = easeAmplitudes([3, 8], [8, 3], 0.14, true)
    expect(amps).toEqual([8, 3])
    expect(settled).toBe(true)
  })

  it('settles once every segment is within 0.02px of its target', () => {
    expect(easeAmplitudes([7.99], [8], 0.14, false).settled).toBe(true)
    expect(easeAmplitudes([7.9], [8], 0.14, false).settled).toBe(false)
  })
})

describe('buildRailPath', () => {
  it('joins the node centres with straight segments', () => {
    expect(buildRailPath(HORIZONTAL)).toBe('M0.0 20.0 L100.0 20.0 L200.0 20.0 L300.0 20.0 L400.0 20.0 L500.0 20.0')
  })

  it('returns an empty path for fewer than two nodes', () => {
    expect(buildRailPath([])).toBe('')
    expect(buildRailPath([{ x: 1, y: 2 }])).toBe('')
  })
})

describe('buildSignalPath', () => {
  it('passes exactly through every node centre, first and last included', () => {
    for (const phase of [0, 1.3, 4.1]) {
      const points = parse(buildSignalPath(HORIZONTAL, Array(5).fill(AMP_PICKED), phase))
      for (const node of HORIZONTAL) {
        const hit = points.find((p) => Math.abs(p.x - node.x) < 1e-6 && Math.abs(p.y - node.y) < 1e-6)
        expect(hit, `node ${node.x},${node.y} at phase ${phase}`).toBeDefined()
      }
    }
  })

  it('is a straight line when the amplitude is zero', () => {
    const points = parse(buildSignalPath(VERTICAL, Array(5).fill(0), 2))
    for (const p of points) expect(p.x).toBeCloseTo(22, 1)
  })

  it('never strays further from the rail than its amplitude, on a horizontal and a vertical path', () => {
    const amps = [3, 8, 8, 5.5, 3]
    const horizontal = parse(buildSignalPath(HORIZONTAL, amps, 0.7))
    horizontal.forEach((p) => expect(Math.abs(p.y - 20)).toBeLessThanOrEqual(8 + 0.06))
    const vertical = parse(buildSignalPath(VERTICAL, amps, 0.7))
    vertical.forEach((p) => expect(Math.abs(p.x - 22)).toBeLessThanOrEqual(8 + 0.06))
  })

  it('changes with the phase so the wave travels, and repeats after a full turn', () => {
    const amps = Array(5).fill(AMP_REST)
    const a = buildSignalPath(HORIZONTAL, amps, 0)
    expect(buildSignalPath(HORIZONTAL, amps, 1)).not.toBe(a)
    expect(buildSignalPath(HORIZONTAL, amps, Math.PI * 2)).toBe(a)
  })

  it('returns an empty path for fewer than two nodes', () => {
    expect(buildSignalPath([], [], 0)).toBe('')
  })
})
