'use client'

import { useEffect, useRef } from 'react'

const REACH = 110 // how far apart two points can be and still be joined, in CSS pixels

/**
 * The moving background of the contact card: points that drift and join their neighbours.
 * A pointer over the card joins in as one more point. It is decoration only: it takes no
 * presses, holds still for a visitor who turned motion off, and stops while out of sight.
 */
export default function LinkedPoints() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const color = getComputedStyle(canvas).getPropertyValue('--accent').trim().split(/\s+/).join(',')
    let width = 0
    let height = 0
    let points: Array<{ x: number; y: number; vx: number; vy: number }> = []
    let pointer: { x: number; y: number } | null = null
    let frame = 0
    let visible = false

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const all = pointer ? [...points, pointer] : points
      ctx.lineWidth = 1
      for (let a = 0; a < all.length; a++) {
        for (let b = a + 1; b < all.length; b++) {
          const gap = Math.hypot(all[a]!.x - all[b]!.x, all[a]!.y - all[b]!.y)
          if (gap >= REACH) continue
          ctx.strokeStyle = `rgba(${color},${0.42 * (1 - gap / REACH)})`
          ctx.beginPath()
          ctx.moveTo(all[a]!.x, all[a]!.y)
          ctx.lineTo(all[b]!.x, all[b]!.y)
          ctx.stroke()
        }
      }
      ctx.fillStyle = `rgba(${color},0.7)`
      for (const point of all) {
        ctx.beginPath()
        ctx.arc(point.x, point.y, 1.6, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const step = () => {
      for (const point of points) {
        point.x += point.vx
        point.y += point.vy
        if (point.x < 0 || point.x > width) point.vx *= -1
        if (point.y < 0 || point.y > height) point.vy *= -1
      }
      draw()
      frame = requestAnimationFrame(step)
    }

    const run = () => {
      cancelAnimationFrame(frame)
      if (!visible || width === 0 || document.hidden) return
      if (still) draw()
      else frame = requestAnimationFrame(step)
    }

    const resize = () => {
      const box = canvas.getBoundingClientRect()
      const scale = Math.min(window.devicePixelRatio || 1, 2)
      width = box.width
      height = box.height
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      // About one point for every 100 by 100 pixels, so a phone and a wide screen look equally busy.
      const wanted = Math.max(18, Math.min(90, Math.round((width * height) / 10000)))
      points = Array.from({ length: wanted }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
      }))
      run()
    }

    const follow = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
      pointer = inside ? { x: event.clientX - box.left, y: event.clientY - box.top } : null
      if (still && visible) draw()
    }

    const sized = new ResizeObserver(resize)
    const seen = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      run()
    })
    sized.observe(canvas)
    seen.observe(canvas)
    window.addEventListener('pointermove', follow)
    document.addEventListener('visibilitychange', run)

    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      seen.disconnect()
      window.removeEventListener('pointermove', follow)
      document.removeEventListener('visibilitychange', run)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
