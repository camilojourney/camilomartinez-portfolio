'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { projects } from '@/data/projects'
import { STAGES, projectsAt, type StageId } from '@/data/signal-path'

interface StageFilter {
  /** The stage picked in the hero, or null for all projects. */
  stage: StageId | null
  setStage: (stage: StageId | null) => void
}

/** Outside a provider (the /projects page) nothing is filtered and setStage does nothing. */
const StageFilterContext = createContext<StageFilter>({ stage: null, setStage: () => {} })

export const useStageFilter = () => useContext(StageFilterContext)

export function StageFilterProvider({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<StageId | null>(null)
  const value = useMemo(() => ({ stage, setStage }), [stage])
  return <StageFilterContext.Provider value={value}>{children}</StageFilterContext.Provider>
}

/** The count line above the list, with a way out, plus the polite announcement for screen readers. */
export function StageFilterStatus() {
  const { stage, setStage } = useStageFilter()
  const total = projects.length
  const label = STAGES.find((s) => s.id === stage)?.label
  const shown = stage ? projectsAt(stage).length : total
  const text = `Showing ${shown} of ${total} projects`

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">
        {stage ? `${text}: ${label}.` : `Showing all ${total} projects.`}
      </p>
      {stage && (
        <div className="filter-status mb-6 md:mb-8">
          <span>
            <b className="font-semibold tabular-nums">{text}</b>
            <span className="text-muted"> · Stage: {label}</span>
          </span>
          <button type="button" className="filter-status-clear" onClick={() => setStage(null)}>
            Clear filter
          </button>
        </div>
      )}
    </>
  )
}
