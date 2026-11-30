import React from 'react';
import { createRoot } from 'react-dom/client';
import { ActivityHeatmap } from '../../../src/components/features/whoop/ActivityHeatmap';
import { ActivityDistributionChart } from '../../../src/components/features/whoop/ActivityDistributionChart';
import { StrainVsRecoveryChart } from '../../../src/components/features/whoop/StrainVsRecoveryChart';
import { WeeklyHabitsChart } from '../../../src/components/features/whoop/WeeklyHabitsChart';
import { AccountabilityDashboard } from '../../../src/components/features/whoop/AccountabilityDashboard';
import { habitWeeks } from '../../../src/components/features/whoop/habit-fixtures';
import { RecoveryChart } from '../../../src/components/features/whoop/RecoveryChart';
import WorkoutTimeChart from '../../../src/components/features/whoop/WorkoutTimeChart';
import { WeeklySignals } from '../../../src/components/features/whoop/WeeklySignals';
import { weeklySignals } from '../../../src/components/features/whoop/weekly-signals';
import { WeeklyComparison } from '../../../src/components/features/whoop/WeeklyComparison';
import { weeklyRecovery } from '../../../src/components/features/whoop/weekly-recovery';
import '../../../src/styles/globals.css';
import '../../../src/styles/habits.css';

const workouts = ['Weightlifting', 'Running', 'Boxing'].map((sport_name, index) => ({
  id: String(index),
  sport_name,
  start_time: `2026-01-0${index + 1}T12:00:00Z`,
  end_time: `2026-01-0${index + 1}T13:00:00Z`,
}));
const monthlyTrainingDays = [{ month: '2026-01', trainingDays: 3, daysInMonth: 31 }];
const recoveries = [20, 50, 80].map((recovery_score, index) => ({
  created_at: `2026-01-0${index + 1}T12:00:00Z`,
  updated_at: `2026-01-0${index + 1}T12:00:00Z`,
  score: { recovery_score, user_calibrating: false, resting_heart_rate: 50, hrv_rmssd_ms: 60 },
}));

// Five recorded days; a second reading on Monday must not give Monday twice the weight.
const dates = ['06', '06', '07', '08', '09', '10', '13', '14', '15'].map(day => `2025-01-${day}`);
const weeks = weeklyRecovery(
  dates.map((date, i) => ({ formatted_date: date, strain: [3, 5, 6, 8, 10, 12, 0, 21, 21][i]! })),
  dates.map((date, i) => ({ strain_date: date, strain: 15, recovery_score: [39, 41, 50, 60, 70, 80, 99, 0, 5][i]! })),
);

const mornings = Array.from({ length: 56 }, (_, i) => ({
  date: new Date(Date.UTC(2025, 0, 6 + i)).toISOString().slice(0, 10),
  hrvMs: 100 - i, restingBpm: 55, hoursAsleep: 7,
}));
const observed = {
  strain: new Map(mornings.map((m,i) => [m.date,i >= 49 ? 12 : 10])),
  recovery: new Map(mornings.map((m,i) => [m.date,i >= 42 ? 70 : 75])),
};
const training = workouts.slice(0,2).map(w => ({...w,start_time: '2025-03-02T16:00:00Z'}));

// The habits board on 2026-12-02: 13 weeks of 2025, then 2026 up to the running week of Nov 29.
// Every 2026 week is the same but the last ended one (Nov 22), which has no workout spread, and the running one.
const steady = { trainingDays: 2, meditationCount: 1, stdSleepStartHour: 0.5, stdWakeHour: 1, stdWorkoutHour: 2 };
const boardWeeks = [
  ...habitWeeks('2025-10-05', 13, () => ({ trainingDays: 3, meditationCount: 2, stdSleepStartHour: 1, stdWakeHour: 1.5, stdWorkoutHour: 1 })),
  ...habitWeeks('2026-01-04', 48, index => {
    if (index === 46) return { trainingDays: 4, meditationCount: 0, stdSleepStartHour: 0.75, stdWakeHour: 0.5 };
    return index === 47 ? { trainingDays: 1 } : steady;
  }),
];

createRoot(document.getElementById('charts')!).render(
  <div className="mx-auto max-w-6xl space-y-16 p-6">
    <section aria-label="Weekly comparison fixture">
      <WeeklyComparison recovery={{ week: weeks, day: [{ week: '2025-01-06', days: 1, strainSum: 8, value: 60 }] }}
        hrv={{ day: [], week: [{ week: '2025-01-06', days: 5, strainSum: 40, value: 72.5 }] }}
        sleep={{ day: [], week: [{ week: '2025-01-06', days: 5, strainSum: 40, value: 80 }] }} />
    </section>
    <section aria-label="Weekly comparison without HRV"><WeeklyComparison recovery={{ day: [], week: [] }} /></section>
    <section aria-label="Measured weekly signals"><WeeklySignals data={weeklySignals(observed, training, mornings)} /></section>
    <section aria-label="Signals without morning history"><WeeklySignals data={weeklySignals(observed, training)} /></section>
    <section aria-label="Heatmap">
      <ActivityHeatmap data={Array.from({ length: 22 }, (_, strain) => ({
        formatted_date: `2026-01-${String(strain + 1).padStart(2, '0')}`, strain,
      }))} />
    </section>
    <section aria-label="Training">
      <ActivityDistributionChart data={workouts} monthlyTrainingDays={monthlyTrainingDays} />
    </section>
    <section aria-label="Distribution"><ActivityDistributionChart data={workouts} /></section>
    <section aria-label="Correlation">
      <StrainVsRecoveryChart data={recoveries.map((record, index) => ({
        strain_date: record.created_at, strain: 5 + index * 5, recovery_score: record.score.recovery_score,
      }))} />
    </section>
    <section aria-label="Habits">
      <WeeklyHabitsChart year={2026} lastCompleted="2026-01-04" yearToDate weeks={[{
        weekStart: '2026-01-04', weekEnd: '2026-01-10', meditationCount: 3, trainingDays: 5,
        avgWakeHour: 7, stdWakeHour: 0.5, avgWorkoutHour: 8, stdWorkoutHour: 0.7,
        avgSleepStartHour: 23, stdSleepStartHour: 0.6,
      }]} />
    </section>
    <section aria-label="Habits board"><AccountabilityDashboard weeks={boardWeeks} today="2026-12-02" /></section>
    <section aria-label="Recovery"><RecoveryChart data={recoveries} /></section>
    <section aria-label="Workout times">
      <WorkoutTimeChart goalTime="08:30" data={[
        { date: '2026-01-01', time: '07:30', timeAsMinutes: 450, workoutType: 'Running' },
        { date: '2026-01-02', time: '09:30', timeAsMinutes: 570, workoutType: 'Weightlifting' },
        { date: '2026-01-03', time: '08:00', timeAsMinutes: 480, workoutType: 'Boxing' },
      ]} />
    </section>
  </div>,
);
