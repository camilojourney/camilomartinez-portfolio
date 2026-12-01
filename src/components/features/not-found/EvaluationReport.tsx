'use client'

import { useState } from 'react'

const RERUNS = [
  'Run 2. Checked again. Still not here.',
  'Run 3. Still not here. Stopping after three failed runs.',
]

/** The joke on the not found page: the missing page as a failed test, which can be run again twice. */
export default function EvaluationReport({ children }: { children: React.ReactNode }) {
  const [reruns, setReruns] = useState(0)
  const paused = reruns === RERUNS.length
  const rows = [
    ['Test', 'Does this page exist?'],
    ['Expected', 'A page'],
    ['Got', 'Nothing'],
  ]

  return (
    <>
      <div role="group" aria-label="Evaluation report" className="mx-auto mt-6 w-full max-w-md rounded-lg border border-line bg-surface text-left font-mono text-[0.8125rem]">
        <dl>
          {rows.map(([term, value]) => (
            <div key={term} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 border-b border-line px-3.5 py-2">
              <dt className="text-muted">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 border-b border-line px-3.5 py-2">
            <dt className="text-muted">Verdict</dt>
            <dd className="font-semibold text-danger">FAIL · confidence 100%</dd>
          </div>
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 px-3.5 py-2">
            <dt className="text-muted">Reviewer</dt>
            <dd aria-live="polite">{reruns === 0 ? 'Checked by a human. Still not here.' : RERUNS[reruns - 1]}</dd>
          </div>
        </dl>
      </div>
      <div className="mx-auto mt-8 flex w-fit max-w-full flex-wrap justify-center gap-3">
        {children}
        <button type="button" className="btn-secondary" disabled={paused} onClick={() => setReruns((n) => n + 1)}>
          {paused ? 'Paused after three failed runs' : 'Run the test again'}
        </button>
      </div>
    </>
  )
}
