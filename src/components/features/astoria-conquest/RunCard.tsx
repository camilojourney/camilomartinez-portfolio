'use client';

import { HEART_RATE_ZONE_DEFINITIONS } from '@/lib/astoria/zones'
import type { ExperimentRun } from '@/lib/astoria/experiment'

const formatDuration = (seconds: number) => (seconds < 60 ? `${seconds.toFixed(0)} sec` : `${(seconds / 60).toFixed(1)} min`)

/** One run in full: distance, time, speed, strain, heart rate and the time in each zone. Pressing it picks the run. */
export function RunCard({ run, isSelected, onClick }: { run: ExperimentRun; isSelected: boolean; onClick: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      className={`cursor-pointer rounded-lg border bg-surface-2 p-4 transition-colors ${isSelected ? 'border-accent' : 'border-transparent hover:border-line-strong'}`}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onClick()
      }}
    >
      <div className="mb-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <h3 className="font-medium text-ink">Run #{run.number}</h3>
          <p className="text-sm text-muted">{run.name}</p>
        </div>
        <span className="text-sm text-muted">{run.startedAt}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="text-muted">Distance: </span>
          <span className="text-ink">{(run.distanceMeters / 1000).toFixed(2)} km</span>
        </div>
        <div>
          <span className="text-muted">Time: </span>
          <span className="text-ink">
            {Math.floor(run.durationSeconds / 60)}:{(run.durationSeconds % 60).toString().padStart(2, '0')}
          </span>
        </div>
        <div>
          <span className="text-muted">Avg Speed: </span>
          <span className="text-ink">{((run.distanceMeters / run.durationSeconds) * 3.6).toFixed(1)} km/h</span>
        </div>
        <div>
          <span className="text-muted">WHOOP Strain: </span>
          <span className="text-ink">{run.whoopStrain ? run.whoopStrain.toFixed(1) : 'N/A'}</span>
        </div>
        <div>
          <span className="text-muted">Avg HR: </span>
          <span className="text-ink">{run.avgHeartRate ? `${run.avgHeartRate} bpm` : 'N/A'}</span>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface">
          {HEART_RATE_ZONE_DEFINITIONS.map((zone) => {
            const seconds = run.zones[zone.key]
            if (!seconds) return null
            const percentage = (seconds / run.durationSeconds) * 100
            return (
              <div
                key={zone.key}
                className={`${zone.barClass} h-full`}
                style={{ width: `${percentage}%` }}
                title={`${zone.label}: ${formatDuration(seconds)} (${percentage.toFixed(1)}%)`}
              />
            )
          })}
        </div>

        <div className="grid grid-cols-1 gap-1 text-xs text-muted">
          {HEART_RATE_ZONE_DEFINITIONS.map((zone) => (
            <div key={zone.key} className="flex items-center gap-2">
              <span className={`inline-flex h-2 w-2 rounded-full ${zone.barClass}`} aria-hidden />
              <span>
                {zone.label} · {zone.name}{' '}
                {run.zones[zone.key] ? `(${formatDuration(run.zones[zone.key])})` : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
