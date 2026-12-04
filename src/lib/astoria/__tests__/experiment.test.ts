import { describe, expect, it } from 'vitest'
import { loadExperiment } from '../experiment'

describe('the Astoria experiment, as it ended', () => {
  const experiment = loadExperiment()

  it('gives the final numbers', () => {
    expect(experiment.summary).toEqual({
      coveredMiles: 24.25,
      totalMiles: 172.05,
      percentCovered: 14.09,
      coveredSegments: 686,
      totalSegments: 2104,
    })
    expect(experiment.runs).toHaveLength(8)
    expect(experiment.distanceMiles).toBe(53.2)
    expect(experiment.hours).toBe(10.1)
    expect(experiment.period).toEqual({ from: '21 Sep', to: '14 Dec', months: 'Sep to Dec', year: 2025 })
  })

  it('lists the runs from first to last, as a reader sees them', () => {
    expect(experiment.runs.map((run) => [run.number, run.day, run.miles, run.minutes])).toEqual([
      [1, '21 Sep', 8, 87],
      [2, '5 Oct', 6.9, 76],
      [3, '12 Oct', 6.4, 62],
      [4, '19 Oct', 6.4, 66],
      [5, '26 Oct', 9.4, 130],
      [6, '16 Nov', 7.7, 84],
      [7, '23 Nov', 8.2, 97],
      [8, '14 Dec', 0.3, 5],
    ])
  })

  it('tells each run in New York time, wherever the page is built or read', () => {
    expect(experiment.runs[0]!.startedAt).toBe('Sep 21, 2025 at 11:29 AM')
    expect(experiment.runs.map((run) => run.week)).toEqual(['Sep 15', 'Sep 29', 'Oct 6', 'Oct 13', 'Oct 20', 'Nov 10', 'Nov 17', 'Dec 8'])
  })

  it('files the time in each heart rate zone under the right zone, in seconds', () => {
    const first = experiment.runs[0]!
    // The data file gives minutes: rest 1.63, light 21.33, moderate 25.27, hard 33.52, peak 5.33, max 0.
    expect(first.zones.zone0).toBeCloseTo(1.63 * 60)
    expect(first.zones.zone3).toBeCloseTo(33.52 * 60)
    expect(first.zones.zone5).toBe(0)
    const total = Object.values(first.zones).reduce((sum, seconds) => sum + seconds, 0)
    expect(Math.abs(total - first.durationSeconds)).toBeLessThan(5)
  })

  it('draws the streets, the covered streets and every route on one map', () => {
    const { width, height, streets, covered } = experiment.map
    expect(width).toBe(1000)
    expect(height).toBeGreaterThan(500)
    for (const path of [streets, covered, ...experiment.runs.map((run) => run.route)]) {
      expect(path).toMatch(/^M[\d.]+ [\d.]+l/)
      // Every point of every line stays on the map.
      for (const line of path.split('M').slice(1)) {
        const [start, steps = ''] = line.split('l')
        let [x, y] = start!.split(' ').map(Number) as [number, number]
        const moves = steps.trim() ? steps.trim().split(' ').map(Number) : []
        for (let i = 0; i < moves.length; i += 2) {
          x += moves[i]!
          y += moves[i + 1]!
          expect(x).toBeGreaterThanOrEqual(0)
          expect(x).toBeLessThanOrEqual(width)
          expect(y).toBeGreaterThanOrEqual(0)
          expect(y).toBeLessThanOrEqual(height)
        }
      }
    }
    expect(streets.length).toBeGreaterThan(covered.length)
  })
})
