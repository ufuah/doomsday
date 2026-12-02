import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useStore, mod, N } from '../store'
import { scenes } from '../data/scenes'
import Photo from './Photo'
import styles from '../../styles/Stage.module.css'
import useImageTheme from '../../hooks/useImageTheme'


const STEP = 360 / N
const DEG_PER_PX = 0.28

export default function Carousel() {
  const stage = useRef(null)
  const cam = useRef(null)
  const bob = useRef(null)
  const cyl = useRef(null)
  const flash = useRef(null)
  const panels = useRef([])
  const rot = useRef({ v: 0 })
  const dims = useRef({ pw: 300, ph: 480, r: 400 })
  const [dim, setDim] = useState(dims.current)
  const drag = useRef({ on: false, x: 0, v: 0, moved: 0, lastX: 0, lastT: 0, vel: 0 })
  const firstIndex = useRef(true)


  const phase = useStore((s) => s.phase)
  const index = useStore((s) => s.index)
  const active = mod(index)

  useImageTheme(active)
  // write cylinder rotation + per-panel light falloff straight to the DOM
  const apply = useCallback(() => {
    const { r } = dims.current
    const v = rot.current.v
    if (!cyl.current) return
    cyl.current.style.transform = `translateZ(${-r}px) rotateY(${-v}deg)`
    panels.current.forEach((el, i) => {
      if (!el) return
      const d = ((((i * STEP - v) % 360) + 540) % 360) - 180
      const f = Math.max(0, Math.cos((d * Math.PI) / 180))
      el.style.filter = `brightness(${0.22 + 0.78 * f}) saturate(${0.5 + 0.5 * f})`
    })
  }, [])

  // size panels + radius from the stage box (desktop wide, mobile tall)
  useEffect(() => {
    const el = stage.current
    const measure = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      const mobile = window.innerWidth < 768
      const ph = Math.min(h * 0.82, 660)
      const pw = mobile ? Math.min(w * 0.64, ph * 0.62, 320) : Math.min(w * 0.24, ph * 0.72, 470)
      const r = (pw / 2 / Math.tan(Math.PI / N)) * 1.1 + 24
      dims.current = { pw, ph, r }
      setDim({ pw, ph, r })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    apply()
  }, [dim, apply])

  // start hidden, spun far back
  useEffect(() => {
    gsap.set(cam.current, { autoAlpha: 0, z: -1200 })
    rot.current.v = -STEP * 7
    apply()
  }, [apply])

  // cinematic entrance
  useEffect(() => {
    if (phase !== 'intro') return
    const tl = gsap.timeline({ onComplete: () => useStore.getState().setPhase('ready') })
    tl.to(cam.current, { autoAlpha: 1, z: 0, duration: 2.6, ease: 'power3.out' }, 0).to(
      rot.current,
      { v: 0, duration: 3.4, ease: 'power4.out', onUpdate: apply },
      0
    )
    return () => tl.kill()
  }, [phase, apply])

  // idle float + mouse parallax
  useEffect(() => {
    const float = gsap.to(bob.current, { y: -14, duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    const rx = gsap.quickTo(cam.current, 'rotationX', { duration: 1.2, ease: 'power3' })
    const ry = gsap.quickTo(cam.current, 'rotationY', { duration: 1.2, ease: 'power3' })
    const mv = (e) => {
      if (e.pointerType === 'touch') return
      ry((e.clientX / window.innerWidth - 0.5) * 10)
      rx(-(e.clientY / window.innerHeight - 0.5) * 6)
    }
    window.addEventListener('pointermove', mv)
    return () => {
      float.kill()
      window.removeEventListener('pointermove', mv)
    }
  }, [])

  const snap = useCallback(
    (i) => gsap.to(rot.current, { v: i * STEP, duration: 0.8, ease: 'power3.out', overwrite: true, onUpdate: apply }),
    [apply]
  )

  // spin + dolly pulse + shake + flash whenever the active index changes
  useEffect(() => {
    if (phase !== 'ready') return
    if (firstIndex.current) {
      firstIndex.current = false
      return
    }
    gsap.to(rot.current, { v: index * STEP, duration: 1.7, ease: 'power4.inOut', overwrite: true, onUpdate: apply })
    gsap.killTweensOf(cam.current, 'z,x,y')
    gsap.fromTo(cam.current, { z: 0 }, { z: -220, duration: 0.85, yoyo: true, repeat: 1, ease: 'sine.inOut' })
    gsap.fromTo(
      cam.current,
      { x: 0, y: 0 },
      {
        x: 'random(-7,7)',
        y: 'random(-4,4)',
        duration: 0.04,
        repeat: 14,
        yoyo: true,
        repeatRefresh: true,
        ease: 'none',
        onComplete: () => gsap.set(cam.current, { x: 0, y: 0 }),
      }
    )
    gsap.fromTo(flash.current, { opacity: 0.32 }, { opacity: 0, duration: 0.9, ease: 'power2.out' })
  }, [index, phase, apply])

  // keyboard + wheel
  useEffect(() => {
    if (phase !== 'ready') return
    let lock = 0
    const { next, prev } = useStore.getState()
    const key = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next()
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') prev()
    }
    const wheel = (e) => {
      const d = e.deltaY + e.deltaX
      const now = performance.now()
      if (now < lock || Math.abs(d) < 12) return
      lock = now + 900
      d > 0 ? next() : prev()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('wheel', wheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('wheel', wheel)
    }
  }, [phase])

  // drag / swipe with momentum, tap a side panel to bring it forward
  const down = (e) => {
    if (phase !== 'ready') return
    const d = drag.current
    Object.assign(d, { on: true, x: e.clientX, v: rot.current.v, moved: 0, lastX: e.clientX, lastT: performance.now(), vel: 0 })
    gsap.killTweensOf(rot.current)
    stage.current.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const d = drag.current
    if (!d.on) return
    const dx = e.clientX - d.x
    d.moved = Math.max(d.moved, Math.abs(dx))
    rot.current.v = d.v - dx * DEG_PER_PX
    const now = performance.now()
    const dt = now - d.lastT
    if (dt > 0) d.vel = d.vel * 0.7 + ((e.clientX - d.lastX) / dt) * 0.3
    d.lastX = e.clientX
    d.lastT = now
    apply()
  }
  const up = (e) => {
    const d = drag.current
    if (!d.on) return
    d.on = false
    const s = useStore.getState()
    if (d.moved < 6) {
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-i]')
      if (hit && +hit.dataset.i !== mod(s.index)) return s.goScene(+hit.dataset.i)
      return snap(s.index)
    }
    const target = Math.round((rot.current.v - d.vel * DEG_PER_PX * 220) / STEP)
    target === s.index ? snap(target) : s.goTo(target)
  }

  return (
    <div
      className={styles.stage}
      ref={stage}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div className={styles.cam} ref={cam}>
        <div className={styles.bob} ref={bob}>
          <div className={styles.cyl} ref={cyl}>
            {scenes.map((s, i) => (
              <div
                key={s.id}
                data-i={i}
                ref={(el) => (panels.current[i] = el)}
                className={`${styles.panel} ${i === active ? styles.on : ''}`}
                style={{
                  width: dim.pw,
                  height: dim.ph,
                  marginLeft: -dim.pw / 2,
                  marginTop: -dim.ph / 2,
                  transform: `rotateY(${i * STEP}deg) translateZ(${dim.r}px)`,
                  '--pa': `rgb(${s.rgb})`,
                }}
              >
                <div className={styles.face} style={{ background: s.gradient }}>
                  <Photo scene={s} eager={i < 2} />
                  <i className={styles.shade} />
                  <b className={styles.num}>{String(i + 1).padStart(2, '0')}</b>
                  <span className={styles.tag}>{s.place}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.floor} />
      <div className={styles.flash} ref={flash} />
    </div>
  )
}
