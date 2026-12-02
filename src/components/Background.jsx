import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useStore, mod } from '../store'
import { scenes } from '../data/scenes'
import { theme } from '../../hooks/useImageTheme'
import Photo from './Photo'
import styles from './../../styles/Background.module.css'

export default function Background() {
  const active = useStore((s) => mod(s.index))
  const layers = useRef([])
  const canvas = useRef(null)

  // crossfade scene backdrop (colour theme is handled by useImageTheme)
  useEffect(() => {
    layers.current.forEach((l, i) =>
      gsap.to(l, { autoAlpha: i === active ? 1 : 0, duration: 1.7, ease: 'power2.inOut', overwrite: 'auto' })
    )
  }, [active])

  // slow Ken Burns drift on every backdrop
  useEffect(() => {
    const tweens = layers.current.map((l, i) => {
      const el = l?.querySelector('img')
      if (!el) return null
      return gsap.fromTo(
        el,
        { scale: 1.08, xPercent: i % 2 ? 1.6 : -1.6 },
        { scale: 1.24, xPercent: i % 2 ? -1.6 : 1.6, duration: 26, ease: 'none', yoyo: true, repeat: -1 }
      )
    })
    return () => tweens.forEach((t) => t && t.kill())
  }, [])

  // embers rising + ash falling
  useEffect(() => {
    const c = canvas.current
    const ctx = c.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0, h = 0, ps = []

    const spawn = (p, init) => {
      const ash = Math.random() < 0.35
      p.ash = ash
      p.x = Math.random() * w
      p.y = init ? Math.random() * h : ash ? -10 : h + 10
      p.r = ash ? Math.random() * 1.8 + 0.6 : Math.random() * 2.2 + 0.5
      p.vy = (ash ? 1 : -1) * (Math.random() * 0.5 + 0.25) * (ash ? 0.6 : 1.4)
      p.vx = (Math.random() - 0.5) * 0.4
      p.ph = Math.random() * 6.28
      p.a = Math.random() * 0.7 + 0.2
      return p
    }
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      c.width = w * dpr
      c.height = h * dpr
      c.style.width = w + 'px'
      c.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ps = Array.from({ length: w < 768 ? 60 : 130 }, () => spawn({}, true))
    }
    resize()
    window.addEventListener('resize', resize)

    const tick = (_t, dt) => {
      const k = Math.min(dt / 16.7, 3)
      const r = theme.ar | 0, g = theme.ag | 0, b = theme.ab | 0
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (const p of ps) {
        p.ph += 0.02 * k
        p.x += (p.vx + Math.sin(p.ph) * 0.35) * k
        p.y += p.vy * k
        if (p.y < -20 || p.y > h + 20) spawn(p, false)
        if (p.ash) {
          ctx.fillStyle = `rgba(190,190,195,${p.a * 0.35})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, 6.283)
          ctx.fill()
        } else {
          ctx.fillStyle = `rgba(${r},${g},${b},${p.a * 0.12})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r * 4, 0, 6.283)
          ctx.fill()
          ctx.fillStyle = `rgba(${r},${g},${b},${p.a})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, 6.283)
          ctx.fill()
        }
      }
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <>
      <div className={styles.bg}>
        {scenes.map((s, i) => (
          <div key={s.id} className={styles.bgl} ref={(el) => (layers.current[i] = el)} style={{ background: s.gradient }}>
            <Photo scene={s} eager={i === 0} />
          </div>
        ))}
      </div>
      <canvas className={styles.embers} ref={canvas} />
    </>
  )
}