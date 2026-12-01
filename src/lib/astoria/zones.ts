import type { HeartRateZoneKey, HeartRateZonesDisplay, HeartRateZonesData } from '@/types/astoria'

export interface HeartRateZoneDefinition {
  key: HeartRateZoneKey
  label: string
  name: string
  subtitle: string
  intensity: string
  heartRate: string
  description: string
  barClass: string
}

export const HEART_RATE_ZONE_DEFINITIONS: HeartRateZoneDefinition[] = [
  {
    key: 'zone0',
    label: 'Zone 0',
    name: 'Very Light',
    subtitle: 'Recovery / Warm-up',
    intensity: '0–50% effort',
    heartRate: 'Up to 95 bpm',
    description: 'Easy movement, stretching, walking. Minimal cardiovascular load.',
    barClass: 'bg-slate-500',
  },
  {
    key: 'zone1',
    label: 'Zone 1',
    name: 'Light',
    subtitle: 'Aerobic base',
    intensity: '50–60% effort',
    heartRate: '95–114 bpm',
    description: 'Comfortable pace with steady breathing. Ideal for recovery runs or long endurance work.',
    barClass: 'bg-sky-600',
  },
  {
    key: 'zone2',
    label: 'Zone 2',
    name: 'Moderate',
    subtitle: 'Aerobic endurance',
    intensity: '60–70% effort',
    heartRate: '114–133 bpm',
    description: 'Sustainable pace that builds aerobic capacity and efficient fat utilisation.',
    barClass: 'bg-emerald-600',
  },
  {
    key: 'zone3',
    label: 'Zone 3',
    name: 'Hard',
    subtitle: 'Threshold / Tempo',
    intensity: '70–80% effort',
    heartRate: '133–152 bpm',
    description: 'Challenging but repeatable efforts that improve efficiency and stamina.',
    barClass: 'bg-amber-700',
  },
  {
    key: 'zone4',
    label: 'Zone 4',
    name: 'Very Hard',
    subtitle: 'Anaerobic',
    intensity: '80–90% effort',
    heartRate: '152–171 bpm',
    description: 'High exertion intervals that build power, lactate tolerance, and VO₂ max.',
    barClass: 'bg-orange-600',
  },
  {
    key: 'zone5',
    label: 'Zone 5',
    name: 'Maximum Effort',
    subtitle: 'Sprint / Max HR',
    intensity: '90–100% effort',
    heartRate: '171–190 bpm',
    description: 'Peak intensity sprints and finishing kicks. Reserved for short, maximal bursts.',
    barClass: 'bg-red-600',
  },
]

// The data file names the zones by effort and gives minutes in each.
const NAMES_IN_THE_FILE: Record<HeartRateZoneKey, keyof HeartRateZonesData> = {
  zone0: 'rest',
  zone1: 'light',
  zone2: 'moderate',
  zone3: 'hard',
  zone4: 'peak',
  zone5: 'max',
}

/** Seconds in each zone, from the minutes the data file gives. A missing zone counts as none. */
export function extractZoneDurations(zones?: HeartRateZonesData | null): HeartRateZonesDisplay {
  const seconds = (key: HeartRateZoneKey) => Math.max(0, zones?.[NAMES_IN_THE_FILE[key]] ?? 0) * 60
  return {
    zone0: seconds('zone0'),
    zone1: seconds('zone1'),
    zone2: seconds('zone2'),
    zone3: seconds('zone3'),
    zone4: seconds('zone4'),
    zone5: seconds('zone5'),
  }
}
