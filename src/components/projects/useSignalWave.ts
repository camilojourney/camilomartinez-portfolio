'use client'

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import {
  GROUP_REST_STATE,
  GROUP_VECTOR_LENGTH,
  STEER_RANGE_RADII,
  entangledTips,
  followState,
  nearestSphere,
  sharedStateFor,
  turnGroup,
  type BlochAngles,
} from '@/lib/quantum-bloch'
import {
  AMP_EASE_PER_FRAME,
  DOWN_PAGE_GRIP,
  WAVE_SPEED_RAD_PER_SEC,
  buildRailPath,
  buildSignalPath,
  easeAmplitudes,
  easeTouches,
  segmentAmplitudeTargets,
  touchTargets,
  type PathPoint,
  type Touch,
} from '@/lib/signal-path'

const fmt = (n: number) => n.toFixed(1)
/** A finger has no hover, so its touch is kept this long after it lifts: long enough to see a tap. */
const FINGER_LINGER_MS = 900

interface Arrow {
  vec: SVGPathElement | null
  tip: SVGCircleElement | null
}

interface WaveState {
  /** The one state every sphere shows, each turned by its own fixed angle. */
  shared: BlochAngles
  /** Where the pointer is steering the shared state, or null while it drifts. */
  steer: BlochAngles | null
  clock: number
  arrows: Arrow[]
  radius: number
  /** Pixels per unit of a sphere's own drawing, so a vector's length is known on the page. */
  unit: number
  points: PathPoint[]
  amps: number[]
  /** Where the mouse or finger is, in the path box's own coordinates, or null when there is none. */
  pointer: PathPoint | null
  /** How firmly the pointer holds each segment of the wave. */
  touches: Touch[]
  /**
   * Whether the path runs across the page. Then there is room above and below for the wave to take
   * the full grip; running down the page, the stage text sits right beside it and the grip is held back.
   */
  across: boolean
  phase: number
  raf: number
  last: number
  picked: number
  hovered: number
  onScreen: boolean
  still: boolean
}

/**
 * Draws the wave through the stage nodes and turns their entangled state vectors, and keeps both
 * running only while they can be seen. Every sphere shows one shared state turned by its own angle.
 * The sphere closest to the mouse follows it, and so the others move with it. A mouse beside a
 * stretch of the wave grips it like a finger on a string. A finger on a touch screen counts as the
 * mouse: it holds while it is down and for a moment after it lifts.
 * Under prefers-reduced-motion nothing moves on its own: the phase and the shared state hold still,
 * amplitude and steering snap instead of easing, and the wave ignores the mouse and the finger.
 */
export function useSignalWave(picked: number) {
  const pathRef = useRef<HTMLDivElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const railRef = useRef<SVGPathElement | null>(null)
  const sigRef = useRef<SVGPathElement | null>(null)
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([])
  const wave = useRef<WaveState>({
    shared: { ...GROUP_REST_STATE },
    steer: null,
    clock: 0,
    arrows: [],
    radius: 0,
    unit: 1,
    points: [],
    amps: [],
    pointer: null,
    touches: [],
    across: false,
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
    sigRef.current?.setAttribute('d', buildSignalPath(w.points, w.amps, w.phase, w.touches))
    entangledTips(w.shared, w.arrows.length).forEach((tip, i) => {
      w.arrows[i]?.vec?.setAttribute('d', `M0 0L${fmt(tip.x)} ${fmt(tip.y)}`)
      w.arrows[i]?.tip?.setAttribute('cx', fmt(tip.x))
      w.arrows[i]?.tip?.setAttribute('cy', fmt(tip.y))
    })
  }, [])

  /** Moves everything on by `dt` seconds and draws it. Says whether another frame is needed. */
  const advance = useCallback(
    (dt: number) => {
      const w = wave.current
      // Frame-rate independent easing, calibrated to AMP_EASE_PER_FRAME at 60Hz.
      const ease = 1 - Math.pow(1 - AMP_EASE_PER_FRAME, dt * 60)
      const target = segmentAmplitudeTargets(w.amps.length, w.picked, w.hovered)
      const { amps, settled } = easeAmplitudes(w.amps, target, ease, w.still)
      w.amps = amps
      // Reduced motion: the wave holds still, so the pointer does not get to shake it.
      const holding = w.still ? null : w.pointer
      const strength = w.across ? 1 : DOWN_PAGE_GRIP
      const touch = easeTouches(w.touches, touchTargets(w.points, holding, strength), ease, w.still)
      w.touches = touch.touches
      if (!w.still) w.phase += dt * WAVE_SPEED_RAD_PER_SEC
      const turn = turnGroup(w.shared, w.clock, w.steer, dt, w.still)
      w.shared = turn.shared
      w.clock = turn.clock
      paint()
      const travelling = !w.still && w.onScreen && !document.hidden
      return travelling || !settled || !turn.arrived || !touch.settled
    },
    [paint],
  )

  const kick = useCallback(() => {
    const w = wave.current
    if (w.raf) return
    const step = (ts: number) => {
      w.raf = 0
      const dt = Math.min(0.05, Math.max(0, (ts - w.last) / 1000))
      w.last = ts
      if (advance(dt)) w.raf = requestAnimationFrame(step)
    }
    w.last = performance.now()
    w.raf = requestAnimationFrame(step)
  }, [advance])

  /**
   * A pick or a hover changed. With motion, the next frames ease into it. Under reduced motion the
   * change snaps, so it is drawn now: the wave and the text beside it change in the same step.
   */
  const changed = useCallback(() => {
    if (wave.current.still) advance(0)
    kick()
  }, [advance, kick])

  // The picked node comes from the shared filter, so the wave follows Clear filter too.
  useLayoutEffect(() => {
    wave.current.picked = picked
    changed()
  }, [picked, changed])

  const hover = useCallback(
    (index: number) => {
      wave.current.hovered = index
      changed()
    },
    [changed],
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
        w.radius = r.width / 2
        w.unit = r.width / (node.querySelector('svg')?.viewBox.baseVal.width || r.width)
        return [{ x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top }]
      })
      w.arrows = nodeRefs.current.map((node) => ({
        vec: node?.querySelector<SVGPathElement>('[data-vec]') ?? null,
        tip: node?.querySelector<SVGCircleElement>('[data-tip]') ?? null,
      }))
      const [first, second] = w.points
      w.across = !!first && !!second && Math.abs(second.x - first.x) > Math.abs(second.y - first.y)
      railRef.current?.setAttribute('d', buildRailPath(w.points))
      if (w.amps.length !== w.points.length - 1) {
        w.amps = segmentAmplitudeTargets(w.points.length - 1, w.picked, w.hovered)
        w.touches = w.amps.map(() => ({ grip: 0, at: 0.5, lift: 0 }))
      }
      paint()
    }

    // The pointer is followed across the whole page, because the wave and the spheres answer it from
    // well outside the path box. The closest sphere follows it, and the others move with that one
    // through the shared state; beside a stretch of wave it grips that stretch.
    let letGo = 0
    const onPointer = (event: PointerEvent) => {
      const box = pathRef.current
      if (!box || !w.onScreen) return
      window.clearTimeout(letGo)
      const base = box.getBoundingClientRect()
      const x = event.clientX - base.left
      const y = event.clientY - base.top
      w.pointer = { x, y }
      const near = nearestSphere(w.points, w.pointer, w.radius * STEER_RANGE_RADII)
      w.steer = near ? sharedStateFor(followState(near.dx, near.dy, GROUP_VECTOR_LENGTH * w.unit), near.index) : null
      kick()
    }
    const release = () => {
      w.pointer = null
      w.steer = null
      kick()
    }
    // A lifted finger also "leaves" the page, so only a mouse leaving lets go at once.
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') release()
    }
    const onLift = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return
      window.clearTimeout(letGo)
      letGo = window.setTimeout(release, FINGER_LINGER_MS)
    }
    const page = document.documentElement
    window.addEventListener('pointermove', onPointer)
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('pointerup', onLift)
    window.addEventListener('pointercancel', onLift)
    page.addEventListener('pointerleave', onLeave)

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
      window.clearTimeout(letGo)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('pointerup', onLift)
      window.removeEventListener('pointercancel', onLift)
      page.removeEventListener('pointerleave', onLeave)
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', kick)
    }
  }, [kick, paint])

  return { pathRef, svgRef, railRef, sigRef, nodeRefs, hover }
}
