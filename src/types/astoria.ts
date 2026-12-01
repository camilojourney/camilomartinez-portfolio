/** Minutes in each heart rate zone, under the names the Astoria data file uses. */
export interface HeartRateZonesData {
  rest?: number;
  light?: number;
  moderate?: number;
  hard?: number;
  peak?: number;
  max?: number;
}

export type HeartRateZoneKey = 'zone0' | 'zone1' | 'zone2' | 'zone3' | 'zone4' | 'zone5';

/** Seconds in each heart rate zone. */
export type HeartRateZonesDisplay = Record<HeartRateZoneKey, number>;
