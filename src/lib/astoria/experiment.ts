import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import polyline from '@mapbox/polyline'
import type { FeatureCollection, Position } from 'geojson'
import type { HeartRateZonesData, HeartRateZonesDisplay } from '@/types/astoria'
import { extractZoneDurations } from './zones'

/**
 * The Astoria Conquest experiment as it ended. It ran from September to December 2025 and
 * nothing updates it any more, so the three files in public/data/astoria-conquest are final.
 * This module reads them once, on the server, and hands the page everything ready to show.
 */

/** One run, with every date already written out in New York time. */
export interface ExperimentRun {
  id: number
  number: number
  name: string
  /** "21 Sep" */
  day: string
  /** "Sep 21, 2025 at 11:29 AM" */
  startedAt: string
  /** The Monday that starts the run's week, "Sep 15" */
  week: string
  miles: number
  minutes: number
  distanceMeters: number
  durationSeconds: number
  avgHeartRate: number
  whoopStrain: number
  kilojoules: number
  /** Seconds spent in each heart rate zone */
  zones: HeartRateZonesDisplay
  /** The route as an SVG path on the experiment's map */
  route: string
}

export interface Experiment {
  summary: { coveredMiles: number; totalMiles: number; percentCovered: number; coveredSegments: number; totalSegments: number }
  /** First to last */
  runs: ExperimentRun[]
  /** Miles on foot over all runs, which is more than the miles of street covered */
  distanceMiles: number
  hours: number
  period: { from: string; to: string; months: string; year: number }
  /** Every street and every covered street as SVG paths on a width by height canvas */
  map: { width: number; height: number; streets: string; covered: string }
}

interface RawRun {
  id: number
  run_number: number
  name: string
  date: string
  distance_meters: number
  duration_seconds: number
  avg_heart_rate: number | null
  whoop_strain: number | null
  kilojoules: number | null
  polyline: string
  heart_rate_zones: HeartRateZonesData | null
}

interface RawStats {
  summary: { total_miles: number; covered_miles: number; percent_complete: number; total_segments: number; covered_segments: number }
  runs: RawRun[]
}

const METERS_PER_MILE = 1609.34
const MAP_WIDTH = 1000
const MAP_MARGIN = 12

/** The three final files, in public/data/astoria-conquest. */
const FILES = {
  stats: 'astoria-progress-stats.json',
  streets: 'astoria-base-map.geojson',
  covered: 'astoria-covered-streets.geojson',
} as const
export type ExperimentFile = keyof typeof FILES

export const readExperimentFile = <T = unknown>(file: ExperimentFile): T =>
  JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'astoria-conquest', FILES[file]), 'utf8')) as T

/** The lines of a street file, each a list of [longitude, latitude]. */
function linesOf(collection: FeatureCollection): Position[][] {
  return collection.features.flatMap(({ geometry }) =>
    geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : [],
  )
}

// The runs happened in New York, so that is the clock every date is told in, whoever reads the page.
const newYork = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...options })
const partsOf = (format: Intl.DateTimeFormat, date: Date) =>
  Object.fromEntries(format.formatToParts(date).map(({ type, value }) => [type, value])) as Record<string, string>
const DAY = newYork({ year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' })
const CLOCK = newYork({ hour: 'numeric', minute: '2-digit' })
const NUMERIC = newYork({ year: 'numeric', month: 'numeric', day: 'numeric' })
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function weekOf(date: Date): string {
  const { year, month, day } = partsOf(NUMERIC, date)
  const monday = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) - WEEKDAYS.indexOf(partsOf(DAY, date).weekday!)))
  return monday.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
}

let loaded: Experiment | undefined

export function loadExperiment(): Experiment {
  if (loaded) return loaded

  const stats = readExperimentFile<RawStats>('stats')
  const streets = linesOf(readExperimentFile<FeatureCollection>('streets'))
  const covered = linesOf(readExperimentFile<FeatureCollection>('covered'))
  const raw = [...stats.runs].sort((a, b) => a.run_number - b.run_number)
  const routes = raw.map((run) => polyline.decode(run.polyline).map(([latitude, longitude]) => [longitude, latitude]))

  // One flat map for everything: longitude squeezed by the latitude so streets keep their angles.
  const everywhere = [...streets.flat(), ...routes.flat()]
  const west = Math.min(...everywhere.map(([x]) => x!))
  const east = Math.max(...everywhere.map(([x]) => x!))
  const south = Math.min(...everywhere.map(([, y]) => y!))
  const north = Math.max(...everywhere.map(([, y]) => y!))
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180)
  const scale = (MAP_WIDTH - 2 * MAP_MARGIN) / ((east - west) * squeeze)
  const height = Math.round((north - south) * scale + 2 * MAP_MARGIN)
  // Tenths of a unit, kept as whole numbers so the steps between points add up exactly.
  const place = ([x, y]: Position) => [Math.round(((x! - west) * squeeze * scale + MAP_MARGIN) * 10), Math.round(((north - y!) * scale + MAP_MARGIN) * 10)] as const
  const tenths = (value: number) => String(value / 10)
  const draw = (lines: Position[][]) =>
    lines
      .map((line) => {
        const points = line.map(place).filter(([x, y], index, all) => index === 0 || x !== all[index - 1]![0] || y !== all[index - 1]![1])
        const steps = points.slice(1).map(([x, y], index) => `${tenths(x - points[index]![0])} ${tenths(y - points[index]![1])}`)
        return steps.length > 0 ? `M${tenths(points[0]![0])} ${tenths(points[0]![1])}l${steps.join(' ')}` : ''
      })
      .join('')

  const runs = raw.map((run, index): ExperimentRun => {
    const date = new Date(run.date)
    const { month, day, year } = partsOf(DAY, date)
    return {
      id: run.id,
      number: run.run_number,
      name: run.name,
      day: `${day} ${month}`,
      startedAt: `${month} ${day}, ${year} at ${CLOCK.format(date)}`,
      week: weekOf(date),
      miles: Number((run.distance_meters / METERS_PER_MILE).toFixed(1)),
      minutes: Math.round(run.duration_seconds / 60),
      distanceMeters: run.distance_meters,
      durationSeconds: run.duration_seconds,
      avgHeartRate: run.avg_heart_rate ?? 0,
      whoopStrain: run.whoop_strain ?? 0,
      kilojoules: run.kilojoules ?? 0,
      zones: extractZoneDurations(run.heart_rate_zones),
      route: draw([routes[index]!]),
    }
  })

  const first = partsOf(DAY, new Date(raw[0]!.date))
  const last = partsOf(DAY, new Date(raw.at(-1)!.date))

  loaded = {
    summary: {
      coveredMiles: stats.summary.covered_miles,
      totalMiles: stats.summary.total_miles,
      percentCovered: stats.summary.percent_complete,
      coveredSegments: stats.summary.covered_segments,
      totalSegments: stats.summary.total_segments,
    },
    runs,
    distanceMiles: Number((raw.reduce((sum, run) => sum + run.distance_meters, 0) / METERS_PER_MILE).toFixed(1)),
    hours: Number((raw.reduce((sum, run) => sum + run.duration_seconds, 0) / 3600).toFixed(1)),
    period: { from: runs[0]!.day, to: runs.at(-1)!.day, months: `${first.month} to ${last.month}`, year: Number(last.year) },
    map: { width: MAP_WIDTH, height, streets: draw(streets), covered: draw(covered) },
  }
  return loaded
}
