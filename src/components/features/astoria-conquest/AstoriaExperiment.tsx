'use client';

import { useState } from 'react';
import type { Experiment } from '@/lib/astoria/experiment';
import { AstoriaStats } from './AstoriaStats';
import { RunCard } from './RunCard';

/**
 * The part of the Astoria page a reader can press: the final map, the eight runs and their training data.
 * Picking a run, on its small map or on its card, lights up its route and narrows the data to that run.
 * Picking it again goes back to all eight.
 */
export function AstoriaExperiment({ map, runs }: Pick<Experiment, 'map' | 'runs'>) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = runs.find((run) => run.id === selectedId);
  const pick = (id: number) => setSelectedId((current) => (current === id ? null : id));
  const viewBox = `0 0 ${map.width} ${map.height}`;
  // The cards read newest first, as they always have.
  const cards = selected ? [selected] : [...runs].reverse();

  return (
    <>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[3fr,2fr]">
        <div>
          <figure>
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <svg
                viewBox={viewBox}
                role="img"
                aria-label="Map of Astoria with every street in grey and the streets covered on the eight runs in blue"
                className="block h-auto w-full fill-none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={map.streets} className="stroke-line-strong/40" strokeWidth={1.1} />
                <path
                  d={map.covered}
                  data-layer="covered"
                  className={`stroke-accent transition-opacity ${selected ? 'opacity-25' : ''}`}
                  strokeWidth={2.6}
                />
                {selected && <path d={selected.route} data-layer="route" className="stroke-accent" strokeWidth={4.5} />}
              </svg>
            </div>
            <figcaption className="caption mt-3">
              Every street in Astoria in grey. The streets I ran in blue. This is the final map.
            </figcaption>
          </figure>

          <h2 id="astoria-runs" className="title-md mt-10">The eight runs</h2>
          <ul role="group" aria-labelledby="astoria-runs" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {runs.map((run) => (
              <li key={run.id} className="flex">
                <button
                  type="button"
                  aria-pressed={run.id === selectedId}
                  onClick={() => pick(run.id)}
                  className={`flex w-full flex-col rounded-lg border bg-surface p-3 text-left transition-colors ${
                    run.id === selectedId ? 'border-accent' : 'border-line hover:border-line-strong'
                  }`}
                >
                  <svg viewBox={viewBox} aria-hidden="true" className="block h-auto w-full fill-none stroke-accent" strokeLinecap="round" strokeLinejoin="round">
                    <path d={run.route} strokeWidth={2} vectorEffect="non-scaling-stroke" />
                  </svg>
                  <span className="mt-2 block text-sm font-semibold text-ink">Run {run.number}</span>
                  <span className="block text-xs text-muted">
                    {run.day} · {run.miles} mi · {run.minutes} min
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="caption mt-3">Press a run to light up its route on the map. Press it again to show all eight.</p>
        </div>

        {/* On a wide screen the cards run the height of the map column and scroll inside it. */}
        <div className="lg:relative lg:h-full">
          <div className="max-h-[600px] space-y-4 overflow-y-auto pr-2 lg:absolute lg:inset-0 lg:max-h-none" role="group" aria-label="Run details">
            {cards.map((run) => (
              <RunCard key={run.id} run={run} isSelected={run.id === selectedId} onClick={() => pick(run.id)} />
            ))}
          </div>
        </div>
      </div>

      <section aria-labelledby="astoria-training" className="mt-14 border-t border-line pt-10 md:mt-20 md:pt-14">
        <h2 id="astoria-training" className="title-lg">The training data</h2>
        <p className="body-muted mt-3" aria-live="polite">
          {selected ? `Run ${selected.number} on ${selected.day}.` : 'All eight runs.'}
        </p>
        <div className="mt-8">
          <AstoriaStats runs={selected ? [selected] : runs} />
        </div>
      </section>
    </>
  );
}
