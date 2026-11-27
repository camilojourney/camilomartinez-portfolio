import { describe, expect, it } from 'vitest'
import {
  INITIAL_BLOCH_STATE,
  antipodeState,
  buildEntanglementWavePath,
  computeBlochLayout,
  entangledStates,
  formatBlochReadout,
  formatMeasurementTally,
  isAtPole,
  measureSingletPair,
  pointerState,
  projectBlochVector,
  sharedStateFor,
  shortestAngleDelta,
  steerFromPointer,
  turnGroup,
} from '@/lib/quantum-bloch'

describe('quantum-bloch layout and geometry', () => {
  it('computes desktop layout with 80px spheres and a valid wave span', () => {
    const layout = computeBlochLayout(600, 120)

    expect(layout.width).toBe(600)
    expect(layout.height).toBe(120)
    expect(layout.radius).toBe(40)
    expect(layout.spheres[0].name).toBe('A')
    expect(layout.spheres[1].name).toBe('B')
    expect(layout.spheres[0].cx).toBe(52)
    expect(layout.spheres[1].cx).toBe(548)
    expect(layout.waveStart).toBe(98)
    expect(layout.waveEnd).toBe(502)
    expect(layout.labelZeroY).toBeGreaterThan(0)
    expect(layout.labelOneY).toBeLessThan(layout.nameY)
    expect(layout.nameY).toBeLessThanOrEqual(layout.height)
  })

  it('computes narrow (<600px) 96px-tall layout with 60px spheres and non-overlapping labels', () => {
    const layout = computeBlochLayout(358, 96)

    expect(layout.radius).toBe(30)
    expect(layout.spheres[0].cx).toBe(42)
    expect(layout.spheres[1].cx).toBe(316)
    expect(layout.waveEnd - layout.waveStart).toBeGreaterThan(150)
    // Keep vertical clearance between the |1> pole label and A/B sphere label
    expect(layout.nameY - layout.labelOneY).toBeGreaterThanOrEqual(11)
    expect(layout.labelZeroY).toBeGreaterThanOrEqual(8)
    expect(layout.nameY).toBeLessThanOrEqual(96)
  })

  it('clamps tiny or zero widths so geometry stays well-formed', () => {
    const layout = computeBlochLayout(0, 0)

    expect(layout.width).toBe(240)
    expect(layout.height).toBe(120)
    expect(layout.waveEnd).toBeGreaterThan(layout.waveStart)
  })

  it('projects north pole, south pole, and equator points accurately', () => {
    const north = projectBlochVector(100, 60, 40, 0, 0)
    expect(north.x).toBeCloseTo(100, 6)
    expect(north.y).toBeCloseTo(20, 6)

    const south = projectBlochVector(100, 60, 40, Math.PI, 0)
    expect(south.x).toBeCloseTo(100, 6)
    expect(south.y).toBeCloseTo(100, 6)

    const eqX = projectBlochVector(100, 60, 40, Math.PI / 2, 0)
    expect(eqX.x).toBeCloseTo(140, 6)
    expect(eqX.y).toBeCloseTo(60, 6)

    const eqY = projectBlochVector(100, 60, 40, Math.PI / 2, Math.PI / 2)
    expect(eqY.x).toBeCloseTo(100, 6)
    expect(eqY.y).toBeCloseTo(60 + 40 * 0.28, 6)
  })

  it('keeps singlet partner vectors exactly antipodal across sampled states', () => {
    for (let i = 0; i <= 20; i += 1) {
      const theta = (Math.PI * i) / 20
      for (let j = 0; j < 12; j += 1) {
        const phi = -Math.PI + (Math.PI * 2 * j) / 12
        const partner = antipodeState(theta, phi)
        const a = projectBlochVector(0, 0, 40, theta, phi)
        const b = projectBlochVector(0, 0, 40, partner.theta, partner.phi)
        expect(a.x + b.x).toBeCloseTo(0, 6)
        expect(a.y + b.y).toBeCloseTo(0, 6)
      }
    }
  })
})

describe('entanglement wave and angle utilities', () => {
  it('builds a tapered travelling wave path whose amplitude scales with swell', () => {
    const restPath = buildEntanglementWavePath(100, 500, 60, 0, 0)
    const excitedPath = buildEntanglementWavePath(100, 500, 60, 1, 0)

    expect(restPath.startsWith('M100.0 60.0')).toBe(true)
    expect(restPath).toContain(' L')

    const maxExcursion = (path: string, cy: number) =>
      Math.max(
        ...path
          .split(/[ML]/)
          .filter(Boolean)
          .map((pair) => Math.abs(Number(pair.trim().split(' ')[1]) - cy)),
      )

    expect(maxExcursion(restPath, 60)).toBeLessThanOrEqual(3.05)
    expect(maxExcursion(excitedPath, 60)).toBeGreaterThan(10)
    expect(maxExcursion(excitedPath, 60)).toBeLessThanOrEqual(12.05)
  })

  it('returns an empty wave path when span is non-positive', () => {
    expect(buildEntanglementWavePath(200, 200, 60, 0.5, 0)).toBe('')
    expect(buildEntanglementWavePath(220, 180, 60, 0.5, 0)).toBe('')
  })

  it('computes shortest signed angular delta across branch cuts and multi-turn drift', () => {
    expect(shortestAngleDelta(3.1, -3.1)).toBeCloseTo(Math.PI * 2 - 6.2, 6)
    expect(shortestAngleDelta(-3.1, 3.1)).toBeCloseTo(-(Math.PI * 2 - 6.2), 6)
    expect(Math.abs(shortestAngleDelta(15.2, 0.2))).toBeLessThanOrEqual(Math.PI)
  })
})

describe('pointer steering, measurement, and readout formatting', () => {
  it('steers sphere A directly when pointer is near A and mirrors when near B', () => {
    const layout = computeBlochLayout(600, 120)
    const atCenterA = steerFromPointer(layout.spheres[0].cx, layout.cy, layout)
    expect(atCenterA.pointerNear).toBe(true)
    expect(atCenterA.swell).toBeCloseTo(1, 6)
    expect(atCenterA.theta).toBeCloseTo(0, 6)

    const atCenterB = steerFromPointer(layout.spheres[1].cx, layout.cy, layout)
    expect(atCenterB.pointerNear).toBe(true)
    expect(atCenterB.swell).toBeCloseTo(1, 6)
    expect(atCenterB.theta).toBeCloseTo(Math.PI, 6)

    const farMidpoint = steerFromPointer(300, layout.cy, layout)
    expect(farMidpoint.pointerNear).toBe(false)
    expect(farMidpoint.swell).toBe(0)
  })

  it('treats a state within a tenth of a radian of |0⟩ or |1⟩ as at the pole, so idle drift can leave it', () => {
    expect(isAtPole(0)).toBe(true)
    expect(isAtPole(Math.PI)).toBe(true)
    // Both sides of the boundary, at each pole.
    expect(isAtPole(0.1)).toBe(true)
    expect(isAtPole(0.11)).toBe(false)
    expect(isAtPole(Math.PI - 0.1)).toBe(true)
    expect(isAtPole(Math.PI - 0.11)).toBe(false)
    expect(isAtPole(Math.PI / 2)).toBe(false)
    // The resting tilt that idle drift returns to must not count as a pole, or it would never settle.
    expect(isAtPole(INITIAL_BLOCH_STATE.theta)).toBe(false)
  })

  it('counts a pointer that leaves half a pixel off a sphere centre as at the pole', () => {
    const layout = computeBlochLayout(736, 120)
    const offCentreA = steerFromPointer(layout.spheres[0].cx, layout.cy + 0.5, layout)
    expect(offCentreA.theta).toBeGreaterThan(0)
    expect(isAtPole(offCentreA.theta)).toBe(true)

    const offCentreB = steerFromPointer(layout.spheres[1].cx + 0.5, layout.cy, layout)
    expect(offCentreB.theta).toBeLessThan(Math.PI)
    expect(isAtPole(offCentreB.theta)).toBe(true)

    // A pointer a third of the way out from the centre steers to a state idle drift leaves alone.
    const steered = steerFromPointer(layout.spheres[0].cx + layout.radius / 3, layout.cy, layout)
    expect(isAtPole(steered.theta)).toBe(false)
  })

  it('measures singlet pairs with Born probabilities and always opposite outcomes', () => {
    const north = measureSingletPair(0, 0.999)
    expect(north).toEqual({ outA: 0, outB: 1, p0Percent: 100, collapsedTheta: 0 })

    const south = measureSingletPair(Math.PI, 0)
    expect(south).toEqual({ outA: 1, outB: 0, p0Percent: 0, collapsedTheta: Math.PI })

    const eqZero = measureSingletPair(Math.PI / 2, 0.49)
    expect(eqZero).toEqual({ outA: 0, outB: 1, p0Percent: 50, collapsedTheta: 0 })

    const eqOne = measureSingletPair(Math.PI / 2, 0.5)
    expect(eqOne).toEqual({ outA: 1, outB: 0, p0Percent: 50, collapsedTheta: Math.PI })

    for (let i = 0; i <= 10; i += 1) {
      const theta = (Math.PI * i) / 10
      for (const r of [0, 0.1, 0.5, 0.9, 0.9999]) {
        const res = measureSingletPair(theta, r)
        expect(res.outA + res.outB).toBe(1)
        expect(res.collapsedTheta).toBe(res.outA === 0 ? 0 : Math.PI)
      }
    }
  })

  it.each([
    [0, '+ 0.71', '- 0.71'],
    [Math.PI / 2, '+ 0.71i', '- 0.71i'],
    [Math.PI, '- 0.71', '+ 0.71'],
    [3 * Math.PI / 2, '- 0.71i', '+ 0.71i'],
    [Math.PI / 4, '+ (0.50+0.50i)', '+ (-0.50-0.50i)'],
    [-Math.PI / 4, '+ (0.50-0.50i)', '+ (-0.50+0.50i)'],
    [3 * Math.PI / 4, '+ (-0.50+0.50i)', '+ (0.50-0.50i)'],
    [5 * Math.PI / 4, '+ (-0.50-0.50i)', '+ (0.50+0.50i)'],
    [-4 * Math.PI, '+ 0.71', '- 0.71'],
  ] as const)('includes opposite relative phases at azimuth %s', (phi, aTerm, bTerm) => {
    expect(formatBlochReadout(Math.PI / 2, phi, true)).toEqual({
      a: `0.71|0⟩ ${aTerm}|1⟩`,
      b: `0.71|0⟩ ${bTerm}|1⟩`,
      p0Percent: 50,
      measured: true,
    })
  })

  it.each([0, Math.PI])('keeps polar readouts finite and probabilities complementary at theta %s', (theta) => {
    const readout = formatBlochReadout(theta, 0, true)
    expect(readout.a).toBe(theta === 0 ? '1.00|0⟩ + 0.00|1⟩' : '0.00|0⟩ + 1.00|1⟩')
    expect(readout.b).toBe(theta === 0 ? '0.00|0⟩ - 1.00|1⟩' : '1.00|0⟩ + 0.00|1⟩')
    expect(readout.p0Percent).toBe(theta === 0 ? 100 : 0)
  })

  it('formats the initial complex expansions and measurement tally', () => {
    const readout = formatBlochReadout(INITIAL_BLOCH_STATE.theta, INITIAL_BLOCH_STATE.phi, false)
    expect(readout).toEqual({
      a: '0.90|0⟩ + (0.36-0.25i)|1⟩',
      b: '0.43|0⟩ + (-0.74+0.51i)|1⟩',
      p0Percent: 81,
      measured: false,
    })

    const single = formatMeasurementTally(1, {
      outA: 0,
      outB: 1,
      p0Percent: 81,
      collapsedTheta: 0,
    })
    expect(single).toBe(
      'Pair 1: A |0⟩, B |1⟩ (P(A=0) was 81%). 1 pair measured, opposite every time.',
    )

    const multiple = formatMeasurementTally(3, {
      outA: 1,
      outB: 0,
      p0Percent: 19,
      collapsedTheta: Math.PI,
    })
    expect(multiple).toBe(
      'Pair 3: A |1⟩, B |0⟩ (P(A=0) was 19%). 3 pairs measured, opposite every time.',
    )
  })
})

describe('a group of entangled spheres', () => {
  const tips = (shared: { theta: number; phi: number }, count: number) =>
    entangledStates(shared, count).map((s) => projectBlochVector(0, 0, 28, s.theta, s.phi))

  it('points every sphere a different way', () => {
    for (const count of [2, 5, 6]) {
      const group = tips(INITIAL_BLOCH_STATE, count)
      expect(group).toHaveLength(count)
      for (let a = 0; a < count; a += 1) {
        for (let b = a + 1; b < count; b += 1) {
          // More than the tip's own width apart, so the difference can be seen.
          expect(Math.hypot(group[a]!.x - group[b]!.x, group[a]!.y - group[b]!.y)).toBeGreaterThan(7)
        }
      }
    }
  })

  it('moves every sphere when the shared state moves', () => {
    const before = tips({ theta: 0.9, phi: 0.2 }, 5)
    const after = tips({ theta: 0.9, phi: 0.9 }, 5)
    for (let i = 0; i < 5; i += 1) {
      expect(Math.hypot(before[i]!.x - after[i]!.x, before[i]!.y - after[i]!.y)).toBeGreaterThan(1)
    }
  })

  it('keeps the first sphere on the shared state and gives none for an empty group', () => {
    expect(entangledStates({ theta: 0.9, phi: -0.6 }, 5)[0]).toEqual({ theta: 0.9, phi: -0.6 })
    expect(entangledStates(INITIAL_BLOCH_STATE, 0)).toEqual([])
  })

  it('finds the shared state that puts one chosen sphere on a wanted state', () => {
    const wanted = { theta: 1.3, phi: 2.1 }
    for (const index of [0, 1, 2, 3, 4]) {
      const member = entangledStates(sharedStateFor(wanted, index, 5), 5)[index]!
      const got = projectBlochVector(0, 0, 28, member.theta, member.phi)
      const want = projectBlochVector(0, 0, 28, wanted.theta, wanted.phi)
      expect(got.x).toBeCloseTo(want.x, 6)
      expect(got.y).toBeCloseTo(want.y, 6)
    }
  })
})

describe('steering a sphere with the pointer', () => {
  it('stands the vector up at the centre and lays it toward a far pointer', () => {
    expect(pointerState(0, 0, 40).theta).toBe(0)
    const right = pointerState(200, 0, 40)
    expect(right.theta).toBeCloseTo(Math.PI)
    expect(right.phi).toBeCloseTo(0)
    expect(pointerState(0, 44, 40).theta).toBeCloseTo(Math.PI / 2)
    expect(pointerState(0, 44, 40).phi).toBeCloseTo(Math.PI / 2)
  })

  it('gives the two-sphere layout the same answer as before', () => {
    const layout = computeBlochLayout(600, 120)
    const near = steerFromPointer(layout.spheres[0].cx + 30, layout.cy - 20, layout)
    const direct = pointerState(30, -20, layout.radius)
    expect(near.theta).toBeCloseTo(direct.theta)
    expect(near.phi).toBeCloseTo(direct.phi)
  })
})

describe('how a group of spheres moves over time', () => {
  const start = { theta: 0.9, phi: 0 }
  const run = (frames: number, steer: { theta: number; phi: number } | null, still: boolean) => {
    let motion = { shared: start, clock: 0, arrived: false }
    for (let i = 0; i < frames; i += 1) motion = turnGroup(motion.shared, motion.clock, steer, 1 / 60, 0.14, still)
    return motion
  }

  it('turns steadily when left alone: about a tenth of a turn each second, tilt kept off the poles', () => {
    const after = run(60, null, false)
    expect(after.shared.phi).toBeCloseTo(0.6, 2)
    expect(after.shared.theta).toBeGreaterThan(0.6)
    expect(after.shared.theta).toBeLessThan(1.2)
  })

  it('holds still under reduced motion', () => {
    expect(run(60, null, true).shared).toEqual(start)
  })

  it('eases toward the pointer and says when it has arrived', () => {
    const steer = { theta: 1.6, phi: 2 }
    const first = run(1, steer, false)
    expect(first.arrived).toBe(false)
    expect(first.shared.theta).toBeGreaterThan(0.9)
    expect(first.shared.theta).toBeLessThan(1.6)
    const later = run(120, steer, false)
    expect(later.arrived).toBe(true)
    expect(later.shared.theta).toBeCloseTo(1.6, 2)
    expect(later.shared.phi).toBeCloseTo(2, 2)
  })

  it('jumps straight to the pointer under reduced motion', () => {
    const steer = { theta: 1.6, phi: 2 }
    expect(run(1, steer, true)).toEqual({ shared: steer, clock: 0, arrived: true })
  })
})
