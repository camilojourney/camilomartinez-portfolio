'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { HEART_RATE_ZONE_DEFINITIONS } from '@/lib/astoria/zones';
import type { ExperimentRun } from '@/lib/astoria/experiment';

const tooltipStyle = {
  contentStyle: {
    backgroundColor: 'rgb(var(--surface))',
    border: '1px solid rgb(var(--line))',
    borderRadius: '8px',
    color: 'rgb(var(--ink))',
  },
  itemStyle: { color: 'rgb(var(--ink))' },
  labelStyle: { color: 'rgb(var(--ink))' },
};

/** The training data of the given runs: miles per week, pace per run, the totals and the time in each heart rate zone. */
export function AstoriaStats({ runs }: { runs: ExperimentRun[] }) {
  // Miles per week, in the order the weeks happened.
  const weeklyData = [...new Set(runs.map((run) => run.week))].map((week) => ({
    week,
    miles: Number(runs.filter((run) => run.week === week).reduce((sum, run) => sum + run.distanceMeters / 1609.34, 0).toFixed(2)),
  }));

  // Minutes per kilometre for each run.
  const paceData = runs.map((run) => ({
    date: run.startedAt.split(',')[0],
    pace: Number((run.durationSeconds / 60 / (run.distanceMeters / 1000)).toFixed(2)),
  }));

  const sum = (pick: (run: ExperimentRun) => number) => runs.reduce((total, run) => total + pick(run), 0);
  const zoneTotals = HEART_RATE_ZONE_DEFINITIONS.map((zone) => ({ zone, seconds: sum((run) => run.zones[zone.key]) }));
  const totalZoneSeconds = zoneTotals.reduce((total, { seconds }) => total + seconds, 0);
  const share = (seconds: number) => (totalZoneSeconds ? (seconds / totalZoneSeconds) * 100 : 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-lg bg-surface-2 p-4 md:p-6">
          <h3 className="mb-4 text-lg font-medium text-ink">Weekly Miles Progress</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" />
                <XAxis dataKey="week" stroke="rgb(var(--muted))" fontSize="var(--type-chart)" />
                <YAxis
                  stroke="rgb(var(--muted))"
                  fontSize="var(--type-chart)"
                  label={{ value: 'Miles', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: 'rgb(var(--muted))' } }}
                />
                <Tooltip {...tooltipStyle} formatter={(value) => [`${value} miles`, 'Distance']} labelFormatter={(label) => `Week of ${label}`} />
                <Line
                  type="monotone"
                  dataKey="miles"
                  stroke="rgb(var(--accent))"
                  strokeWidth={3}
                  dot={{ fill: 'rgb(var(--accent))', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: 'rgb(var(--accent))', strokeWidth: 2, fill: 'rgb(var(--surface))' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg bg-surface-2 p-4 md:p-6">
          <h3 className="mb-4 text-lg font-medium text-ink">Pace History</h3>
          <p className="mb-4 text-sm text-muted">Lower is faster!</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={paceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" />
                <XAxis dataKey="date" stroke="rgb(var(--muted))" fontSize="var(--type-chart)" />
                <YAxis
                  stroke="rgb(var(--muted))"
                  fontSize="var(--type-chart)"
                  domain={['dataMin - 0.5', 'dataMax + 0.5']}
                  tickFormatter={(value: number) => value.toFixed(1)}
                  label={{ value: 'min/km', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: 'rgb(var(--muted))' } }}
                />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(value) => {
                    const pace = Number(value);
                    const minutes = Math.floor(pace);
                    const seconds = Math.round((pace - minutes) * 60);
                    return [`${minutes}:${seconds.toString().padStart(2, '0')} /km`, 'Pace'];
                  }}
                  labelFormatter={(label) => `Run on ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="pace"
                  stroke="rgb(var(--live))"
                  strokeWidth={3}
                  dot={{ fill: 'rgb(var(--live))', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: 'rgb(var(--live))', strokeWidth: 2, fill: 'rgb(var(--surface))' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard title="Total Runs" value={runs.length.toString()} unit="runs" />
        <StatCard title="Total Distance" value={(sum((run) => run.distanceMeters) / 1000).toFixed(1)} unit="km" />
        <StatCard title="Total Time" value={(sum((run) => run.durationSeconds) / 3600).toFixed(1)} unit="hours" />
        <StatCard title="Avg Speed" value={((sum((run) => run.distanceMeters / run.durationSeconds) / runs.length) * 3.6).toFixed(1)} unit="km/h" />
        <StatCard title="Avg WHOOP Strain" value={(sum((run) => run.whoopStrain) / runs.length).toFixed(1)} />
        <StatCard title="Total Energy" value={(sum((run) => run.kilojoules) / 1000).toFixed(1)} unit="MJ" />
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="mb-2 text-sm font-medium text-muted">Heart Rate Zones Distribution</h3>
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-surface-2">
            {zoneTotals.map(({ zone, seconds }) =>
              seconds ? (
                <div
                  key={zone.key}
                  className={`${zone.barClass} h-full`}
                  style={{ width: `${share(seconds)}%` }}
                  title={`${zone.label}: ${(seconds / 60).toFixed(1)} minutes (${share(seconds).toFixed(1)}%)`}
                />
              ) : null,
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {zoneTotals.map(({ zone, seconds }) => (
            <div key={zone.key} className="flex gap-3 rounded-xl border border-line bg-surface-2 p-4">
              <span className={`inline-flex w-1.5 shrink-0 rounded-full ${zone.barClass}`} aria-hidden />
              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-ink">{zone.label}</span>
                  <span className="text-sm text-muted">{zone.name}</span>
                </div>
                <p className="text-xs text-muted">{zone.subtitle}</p>
                <p className="text-xs text-muted">{zone.intensity} · {zone.heartRate}</p>
                <p className="text-xs text-muted">{zone.description}</p>
                <p className="text-xs text-muted">
                  {(seconds / 60).toFixed(1)} minutes ({share(seconds).toFixed(1)}%)
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, unit }: { title: string; value: string; unit?: string }) {
  return (
    <div className="rounded-lg bg-surface-2 p-4">
      <h3 className="text-sm font-medium text-muted">{title}</h3>
      <p className="mt-1">
        <span className="text-2xl font-bold text-ink">{value}</span>
        {unit && <span className="ml-1 text-sm text-muted">{unit}</span>}
      </p>
    </div>
  );
}
