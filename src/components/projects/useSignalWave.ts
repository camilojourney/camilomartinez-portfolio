'use client'

import { useCallback, useEffect, useRef } from 'react'
import {
  AMP_EASE_PER_FRAME,
  WAVE_SPEED_RAD_PER_SEC,
  buildRailPath,
  buildSignalPath,
  easeAmplitudes,
  segmentAmplitudeTargets,
  type PathPoint,
} from '@/lib/signal-path'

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
export function useSignalWave(picked: number) {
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
