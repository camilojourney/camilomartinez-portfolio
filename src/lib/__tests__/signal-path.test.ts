import { describe, expect, it } from 'vitest'
import {
  AMP_HOVER,
  AMP_PICKED,
  AMP_REST,
  DOWN_PAGE_GRIP,
  TOUCH_REACH_PX,
  buildRailPath,
  buildSignalPath,
  easeAmplitudes,
  easeTouches,
  segmentAmplitudeTargets,
  touchTargets,
  type PathPoint,
  type Touch,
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

/** How far each sampled point of one segment sits from the rail, signed, for a horizontal path. */
function offsets(d: string, from: number, to: number): { x: number; off: number }[] {
  return parse(d)
    .filter((p) => p.x >= from && p.x <= to)
    .map((p) => ({ x: p.x, off: p.y - 20 }))
}
const crossings = (samples: { off: number }[]) =>
  samples.filter((s, i) => i > 0 && Math.sign(s.off) !== 0 && Math.sign(s.off) === -Math.sign(samples[i - 1]!.off)).length
const peak = (samples: { off: number }[]) => Math.max(...samples.map((s) => Math.abs(s.off)))
const NONE: Touch = { grip: 0, at: 0.5, lift: 0 }
const touching = (segment: number, touch: Partial<Touch>): Touch[] =>
  Array.from({ length: 5 }, (_, i) => (i === segment ? { ...NONE, grip: 1, ...touch } : NONE))
const REST = Array(5).fill(AMP_REST)

describe('where the mouse touches the wave', () => {
  it('grips the segment it is over: fully on the line, less with distance, not at all past the reach', () => {
    const on = touchTargets(HORIZONTAL, { x: 150, y: 20 })
    expect(on[1]).toEqual({ grip: 1, at: 0.5, lift: 0 })
    const half = touchTargets(HORIZONTAL, { x: 125, y: 20 + TOUCH_REACH_PX / 2 })[1]!
    expect(half.grip).toBeCloseTo(0.5, 6)
    expect(half.at).toBeCloseTo(0.25, 6)
    expect(half.lift).toBeCloseTo(TOUCH_REACH_PX / 2, 6)
    expect(touchTargets(HORIZONTAL, { x: 150, y: 20 + TOUCH_REACH_PX + 1 })[1]).toBeNull()
  })

  it('leaves every other segment alone, and all of them when there is no mouse', () => {
    const targets = touchTargets(HORIZONTAL, { x: 150, y: 20 })
    expect(targets.map((t) => t !== null)).toEqual([false, true, false, false, false])
    expect(touchTargets(HORIZONTAL, null)).toEqual([null, null, null, null, null])
  })

  it('works on the vertical path too, with the lift measured across it', () => {
    const touch = touchTargets(VERTICAL, { x: 22 - 44, y: 96 })[1]!
    expect(touch.at).toBeCloseTo(0.5, 6)
    expect(Math.abs(touch.lift)).toBeCloseTo(44, 6)
  })

  it('holds at 65% of the grip where the path runs down the page, and still lets go past the reach', () => {
    expect(touchTargets(VERTICAL, { x: 22, y: 96 }, DOWN_PAGE_GRIP)[1]!.grip).toBeCloseTo(0.65, 6)
    expect(touchTargets(VERTICAL, { x: 22 + TOUCH_REACH_PX / 2, y: 96 }, DOWN_PAGE_GRIP)[1]!.grip).toBeCloseTo(0.325, 6)
    expect(touchTargets(VERTICAL, { x: 22 + TOUCH_REACH_PX + 1, y: 96 }, DOWN_PAGE_GRIP)[1]).toBeNull()
  })

  it('eases toward a touch, and lets go by fading in place', () => {
    const start: Touch[] = [NONE]
    const near = easeTouches(start, [{ grip: 1, at: 0.2, lift: 30 }], 0.5, false)
    expect(near.touches[0]!.grip).toBeCloseTo(0.5, 6)
    expect(near.settled).toBe(false)
    const released = easeTouches([{ grip: 0.8, at: 0.2, lift: 30 }], [null], 0.5, false)
    expect(released.touches[0]).toEqual({ grip: 0.4, at: 0.2, lift: 30 })
    expect(easeTouches([{ grip: 0.001, at: 0.2, lift: 30 }], [null], 0.5, false).settled).toBe(true)
  })

  it('jumps straight to the touch when asked to snap', () => {
    expect(easeTouches([NONE], [{ grip: 1, at: 0.2, lift: 30 }], 0.14, true).touches[0]).toEqual({ grip: 1, at: 0.2, lift: 30 })
  })
})

describe('a wave touched by the mouse', () => {
  it('is the same wave as before when nothing touches it', () => {
    for (const phase of [0, 0.7, 3]) {
      expect(buildSignalPath(HORIZONTAL, REST, phase, Array(5).fill(NONE))).toBe(buildSignalPath(HORIZONTAL, REST, phase))
    }
  })

  it('still passes exactly through every node centre', () => {
    const points = parse(buildSignalPath(HORIZONTAL, REST, 1.3, touching(1, { at: 0.3, lift: 25 })))
    for (const node of HORIZONTAL) {
      expect(points.find((p) => Math.abs(p.x - node.x) < 1e-6 && Math.abs(p.y - node.y) < 1e-6)).toBeDefined()
    }
  })

  it('holds still under the mouse while the rest of the segment vibrates', () => {
    // Nodes 96px apart are sampled every 3px, so a quarter and a half of a segment are sampled exactly.
    const grid: PathPoint[] = [0, 96, 192, 288, 384, 480].map((x) => ({ x, y: 20 }))
    for (const phase of [0.2, 1.1, 2.9]) {
      for (const at of [0.25, 0.5]) {
        const samples = offsets(buildSignalPath(grid, REST, phase, touching(1, { at })), 96, 192)
        const under = samples.find((s) => Math.abs(s.x - (96 + at * 96)) < 1e-6)!
        expect(Math.abs(under.off)).toBeLessThan(0.06)
        expect(peak(samples)).toBeGreaterThan(2)
      }
    }
  })

  it('makes shorter waves the nearer the mouse is to a sphere', () => {
    const middle = offsets(buildSignalPath(HORIZONTAL, REST, 0.3, touching(1, { at: 0.5 })), 100, 200)
    const nearSphere = offsets(buildSignalPath(HORIZONTAL, REST, 0.3, touching(1, { at: 0.15 })), 100, 200)
    expect(crossings(nearSphere)).toBeGreaterThan(crossings(middle) + 3)
  })

  it('vibrates harder the firmer the grip', () => {
    const firm = offsets(buildSignalPath(HORIZONTAL, REST, 0.3, touching(1, { grip: 1 })), 100, 200)
    const light = offsets(buildSignalPath(HORIZONTAL, REST, 0.3, touching(1, { grip: 0.2 })), 100, 200)
    expect(peak(firm)).toBeGreaterThan(peak(light) + 3)
  })

  it('bends toward the mouse, whichever side it is on', () => {
    const mean = (samples: { off: number }[]) => samples.reduce((sum, s) => sum + s.off, 0) / samples.length
    const below = offsets(buildSignalPath(HORIZONTAL, REST, 0.3, touching(1, { lift: 25 })), 100, 200)
    const above = offsets(buildSignalPath(HORIZONTAL, REST, 0.3, touching(1, { lift: -25 })), 100, 200)
    expect(mean(below)).toBeGreaterThan(8)
    expect(mean(above)).toBeLessThan(-8)
  })

  it('passes some of the motion to the segments beside it and none further away', () => {
    const quiet = buildSignalPath(HORIZONTAL, REST, 0.9)
    const touched = buildSignalPath(HORIZONTAL, REST, 0.9, touching(1, {}))
    expect(peak(offsets(touched, 201, 299))).toBeGreaterThan(peak(offsets(quiet, 201, 299)) + 1)
    expect(peak(offsets(touched, 1, 99))).toBeGreaterThan(peak(offsets(quiet, 1, 99)) + 1)
    expect(offsets(touched, 301, 399)).toEqual(offsets(quiet, 301, 399))
  })
})

describe('a wave touched where the path runs down a phone screen', () => {
  // On a phone the rail runs down the middle of a 66px column: the screen edge is 49px to its left
  // and the stage text starts 41px to its right. The wave must stay 5px clear of that text.
  const RAIL_X = 49
  const CLEAR_OF_TEXT_PX = 41 - 5
  const PHONE: PathPoint[] = [0, 182, 390, 573, 755].map((y) => ({ x: RAIL_X, y }))

  it('stays clear of the stage text wherever the mouse or finger is, at every moment of the wave', () => {
    let furthest = 0
    for (const picked of [-1, 2]) {
      const amps = segmentAmplitudeTargets(PHONE.length - 1, picked, -1)
      for (let x = -260; x <= 320; x += 37) {
        for (let y = 5; y < 755; y += 97) {
          const touches = touchTargets(PHONE, { x, y }, DOWN_PAGE_GRIP).map((t) => t ?? NONE)
          for (let phase = 0; phase < 2 * Math.PI; phase += Math.PI / 3) {
            for (const point of parse(buildSignalPath(PHONE, amps, phase, touches))) {
              furthest = Math.max(furthest, Math.abs(point.x - RAIL_X))
            }
          }
        }
      }
    }
    expect(furthest).toBeLessThanOrEqual(CLEAR_OF_TEXT_PX)
    // It does answer: a held wave swings well past the 10px it reaches untouched.
    expect(furthest).toBeGreaterThan(20)
  })
})

describe("the owner's wave settings (sent from the tuning page on 2026-11-27)", () => {
  it('rests at 5px, and adds 2.5px beside a hovered stuck point and 5px beside the picked one', () => {
    expect(segmentAmplitudeTargets(5, 2, 3)).toEqual([5, 10, 10, 7.5, 5])
  })

  it('answers the mouse from up to 245px away', () => {
    expect(touchTargets(HORIZONTAL, { x: 150, y: 20 + 244 })[1]).not.toBeNull()
    expect(touchTargets(HORIZONTAL, { x: 150, y: 20 + 246 })[1]).toBeNull()
  })

  it('bends 1.35 times the mouse distance toward it', () => {
    // Under the mouse the vibration stands still, so the offset there is the bend alone.
    const grid: PathPoint[] = [0, 96, 192, 288, 384, 480].map((x) => ({ x, y: 20 }))
    for (const phase of [0.2, 1.1]) {
      const samples = offsets(buildSignalPath(grid, REST, phase, touching(1, { at: 0.5, lift: 20 })), 96, 192)
      expect(samples.find((s) => Math.abs(s.x - 144) < 1e-6)!.off).toBeCloseTo(27, 1)
    }
  })
})
