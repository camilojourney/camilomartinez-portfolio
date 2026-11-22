'use client'

import { useCallback, useEffect, useRef } from 'react'
import DraftTag from '@/components/projects/DraftTag'
import HeroIntro from '@/components/projects/HeroIntro'
import { useStageFilter } from '@/components/projects/stage-filter'
import { projects, type ProjectMeta } from '@/data/projects'
import { STAGES, projectsAt, stagesOf, type StageId } from '@/data/signal-path'
import { SIGNAL_COPY, STAGE_FACTS, stageSubject } from '@/data/signal-path-copy'
import { GITHUB, LINKEDIN, MAILTO, mailtoWithSubject } from '@/lib/site'
import {
  AMP_EASE_PER_FRAME,
  WAVE_SPEED_RAD_PER_SEC,
  buildRailPath,
  buildSignalPath,
  easeAmplitudes,
  segmentAmplitudeTargets,
  type PathPoint,
} from '@/lib/signal-path'

const TOTAL = projects.length
const COUNTS = Object.fromEntries(STAGES.map((s) => [s.id, projectsAt(s.id, projects).length])) as Record<StageId, number>
const ON_PATH = projects.filter((p) => stagesOf(p).length > 0).length
/** Above this many names the panel shows a link to the list instead, on a phone (see .signal-traces). */
const MAX_NAMES_ON_PHONE = 6

interface WaveState {
  points: PathPoint[]
  amps: number[]
  phase: number
  raf: number
  last: number
  picked: number
  hovered: number
  onScreen: boolean
  still: boolean
}

/**
 * Draws the wave through the stage nodes and keeps it running only while it can be seen.
 * Under prefers-reduced-motion the wave holds still: the phase never advances and amplitude snaps.
 */
function useSignalWave(picked: number) {
  const pathRef = useRef<HTMLDivElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const railRef = useRef<SVGPathElement | null>(null)
  const sigRef = useRef<SVGPathElement | null>(null)
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([])
  const wave = useRef<WaveState>({
    points: [],
    amps: [],
    phase: 0,
    raf: 0,
    last: 0,
    picked: -1,
    hovered: -1,
    onScreen: true,
    still: false,
  })

  const paint = useCallback(() => {
    const w = wave.current
    sigRef.current?.setAttribute('d', buildSignalPath(w.points, w.amps, w.phase))
  }, [])

  const kick = useCallback(() => {
    const w = wave.current
    if (w.raf) return
    const step = (ts: number) => {
      w.raf = 0
      const dt = Math.min(0.05, Math.max(0, (ts - w.last) / 1000))
      w.last = ts
      // Frame-rate independent easing, calibrated to AMP_EASE_PER_FRAME at 60Hz.
      const ease = 1 - Math.pow(1 - AMP_EASE_PER_FRAME, dt * 60)
      const target = segmentAmplitudeTargets(w.amps.length, w.picked, w.hovered)
      const { amps, settled } = easeAmplitudes(w.amps, target, ease, w.still)
      w.amps = amps
      if (!w.still) w.phase += dt * WAVE_SPEED_RAD_PER_SEC
      paint()
      const travelling = !w.still && w.onScreen && !document.hidden
      if (travelling || !settled) w.raf = requestAnimationFrame(step)
    }
    w.last = performance.now()
    w.raf = requestAnimationFrame(step)
  }, [paint])

  // The picked node comes from the shared filter, so the wave follows Clear filter too.
  useEffect(() => {
    wave.current.picked = picked
    kick()
  }, [picked, kick])

  const hover = useCallback(
    (index: number) => {
      wave.current.hovered = index
      kick()
    },
    [kick],
  )

  useEffect(() => {
    const w = wave.current
    const measure = () => {
      const box = pathRef.current
      if (!box) return
      const base = box.getBoundingClientRect()
      svgRef.current?.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`)
      w.points = nodeRefs.current.flatMap((node) => {
        if (!node) return []
        const r = node.getBoundingClientRect()
        return [{ x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top }]
      })
      railRef.current?.setAttribute('d', buildRailPath(w.points))
      if (w.amps.length !== w.points.length - 1) {
        w.amps = segmentAmplitudeTargets(w.points.length - 1, w.picked, w.hovered)
      }
      paint()
    }

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => {
      w.still = motion.matches
      kick()
    }
    w.still = motion.matches

    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (pathRef.current) resize?.observe(pathRef.current)
    const intersect =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            w.onScreen = entries.some((e) => e.isIntersecting)
            kick()
          })
        : null
    if (pathRef.current) intersect?.observe(pathRef.current)

    motion.addEventListener('change', onMotion)
    document.addEventListener('visibilitychange', kick)
    // The stage labels change size when the web fonts arrive, which moves the nodes.
    void document.fonts?.ready.then(measure)
    measure()
    kick()

    return () => {
      if (w.raf) cancelAnimationFrame(w.raf)
      w.raf = 0
      resize?.disconnect()
      intersect?.disconnect()
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', kick)
    }
  }, [kick, paint])

  return { pathRef, svgRef, railRef, sigRef, nodeRefs, hover }
}

/** Six dots, one per stage: the stages this project covers, the picked one in blue. */
function Trace({ p, picked }: { p: ProjectMeta; picked: StageId }) {
  const covered = stagesOf(p)
  const names = STAGES.filter((s) => covered.includes(s.id)).map((s) => s.label)
  return (
    <span className="signal-trace" role="img" aria-label={`Stages: ${names.join(', ')}`}>
      {STAGES.map((s) => (
        <i key={s.id} className={covered.includes(s.id) ? (s.id === picked ? 'is-hit' : 'is-on') : undefined} />
      ))}
    </span>
  )
}

function StageDetail({ stage }: { stage: StageId | null }) {
  if (!stage) {
    return (
      <p className="body-muted">
        {ON_PATH} of {TOTAL} projects sit on this path. {SIGNAL_COPY.pathHint.text}
        <DraftTag line={SIGNAL_COPY.pathHint} />
      </p>
    )
  }
  const label = STAGES.find((s) => s.id === stage)?.label
  const items = projectsAt(stage, projects)
  const many = items.length > MAX_NAMES_ON_PHONE
  return (
    <>
      <h3 className="text-[0.9375rem] font-semibold">
        {label}: {items.length} of {TOTAL} projects
      </h3>
      <ul className="signal-traces" data-many={many ? '' : undefined}>
        {items.map((p) => (
          <li key={p.slug}>
            <a href={`#p-${p.slug}`} className="link">
              {p.title}
            </a>
            <Trace p={p} picked={stage} />
          </li>
        ))}
      </ul>
      {many && (
        <p className="signal-many">
          <a href="#featured-heading" className="link mobile-link-target">
            See all {items.length} below
          </a>
        </p>
      )}
    </>
  )
}

export default function SignalPathHero() {
  const { stage, setStage } = useStageFilter()
  const pickedIndex = STAGES.findIndex((s) => s.id === stage)
  const { pathRef, svgRef, railRef, sigRef, nodeRefs, hover } = useSignalWave(pickedIndex)
  const stageLabel = STAGES.find((s) => s.id === stage)?.label

  // One main button. Before a pick it opens a general consulting email; after a pick it is the email
  // about that stage, and the separate "Email me" button below goes away.
  const main = stageLabel
    ? {
        text: `${SIGNAL_COPY.pickedButtonPrefix.text} ${stageLabel.toLowerCase()}`,
        href: mailtoWithSubject(stageSubject(stageLabel)),
        line: SIGNAL_COPY.pickedButtonPrefix,
      }
    : {
        text: SIGNAL_COPY.idleButton.text,
        href: mailtoWithSubject(SIGNAL_COPY.subjectIdle.text),
        line: SIGNAL_COPY.idleButton,
      }

  return (
    <section className="border-b border-line py-12 md:py-20" aria-labelledby="hero-heading">
      <div className="signal-top">
        <div className="rise-in">
          <HeroIntro />
        </div>
        <div className="rise-in rise-in-2">
          <h2 className="title-lg">
            {SIGNAL_COPY.headline.text}
            <DraftTag line={SIGNAL_COPY.headline} />
          </h2>
          <p className="body-muted mt-3 max-w-[34em]">
            {SIGNAL_COPY.pitch.text}
            <DraftTag line={SIGNAL_COPY.pitch} />
          </p>
        </div>
      </div>

      <div ref={pathRef} className="signal-path">
        <svg ref={svgRef} className="signal-wave" aria-hidden="true">
          <path ref={railRef} className="signal-rail" d="" />
          <path ref={sigRef} className="signal-sig" d="" />
        </svg>
        <ol className="signal-stages" aria-label="Filter the work by stage, from research to users">
          {STAGES.map((s, i) => {
            const pressed = s.id === stage
            const fact = STAGE_FACTS[s.id]
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className="signal-stage"
                  aria-pressed={pressed}
                  aria-label={`${s.label}: ${COUNTS[s.id]} of ${TOTAL} projects. ${fact.text}`}
                  onClick={() => setStage(pressed ? null : s.id)}
                  onPointerEnter={() => hover(i)}
                  onPointerLeave={() => hover(-1)}
                >
                  <span
                    ref={(el) => {
                      nodeRefs.current[i] = el
                    }}
                    className="signal-node"
                    aria-hidden="true"
                  />
                  <span className="signal-label">{s.label}</span>
                  <span className="signal-count" aria-hidden="true">
                    {COUNTS[s.id]}
                  </span>
                  <span className="signal-fact" aria-hidden="true">
                    {fact.text}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="signal-detail">
        <StageDetail stage={stage} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1">
          <a href={main.href} className="btn-primary">
            {main.text}
          </a>
          <DraftTag line={main.line} />
        </span>
        {!stage && (
          <a href={MAILTO} className="btn-secondary">
            Email me
          </a>
        )}
        <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="btn-secondary">
          LinkedIn
        </a>
        <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="btn-secondary">
          GitHub
        </a>
      </div>
      <p className="caption mt-4">
        {SIGNAL_COPY.caption.text}
        <DraftTag line={SIGNAL_COPY.caption} /> · New York City or US remote
      </p>
    </section>
  )
}
