import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useStore, mod, N } from '../store'
import { scenes } from '../data/scenes'
import styles from '../../styles/Hud.module.css'

const pad = (n) => String(n).padStart(2, '0')

export default function Hud() {
  const index = useStore((s) => s.index)
  const phase = useStore((s) => s.phase)
  const next = useStore((s) => s.next)
  const prev = useStore((s) => s.prev)
  const goScene = useStore((s) => s.goScene)
  const active = mod(index)

  const root = useRef(null)
  const wrap = useRef(null)
  const [countdown, setCountdown] = useState({
  months: '00',
  days: '00',
  hours: '00',
  minutes: '00',
  seconds: '00',
})
  const [shown, setShown] = useState(active)

  // HUD reveal as the intro starts
  useEffect(() => {
    if (phase === 'boot') return
    gsap.to(root.current.querySelectorAll('[data-hud]'), {
      autoAlpha: 1,
      y: 0,
      duration: 1.2,
      stagger: 0.12,
      delay: 1.8,
      ease: 'power3.out',
    })
  }, [phase])

  // Avengers: Doomsday countdown — Nigeria time (WAT)
  useEffect(() => {
    const releaseDate = new Date('2026-12-18T00:00:00+01:00').getTime()

    const draw = () => {
      const remaining = Math.max(0, releaseDate - Date.now())
      const totalSeconds = Math.floor(remaining / 1000)

      const months = Math.floor(totalSeconds / 2592000)
      const days = Math.floor((totalSeconds % 2592000) / 86400)
      const hours = Math.floor((totalSeconds % 86400) / 3600)
      const minutes = Math.floor((totalSeconds % 3600) / 60)
      const seconds = totalSeconds % 60

      setCountdown({
        months: pad(months),
        days: pad(days),
        hours: pad(hours),
        minutes: pad(minutes),
        seconds: pad(seconds),
      })
    }

    draw()
    const id = setInterval(draw, 1000)

    return () => clearInterval(id)
  }, [])

  // title out → swap → letters in
  useEffect(() => {
    if (phase !== 'ready' || shown === active) return
    const t = gsap.to(wrap.current, { autoAlpha: 0, y: 12, duration: 0.35, onComplete: () => setShown(active) })
    return () => t.kill()
  }, [active, phase, shown])

  useLayoutEffect(() => {
    if (phase === 'boot' || !wrap.current) return
    const q = gsap.utils.selector(wrap.current)
    gsap.set(wrap.current, { autoAlpha: 1, y: 0 })
    gsap.fromTo(
      q('[data-ch]'),
      { yPercent: 110, opacity: 0, filter: 'blur(8px)' },
      { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, stagger: 0.025, ease: 'power4.out', delay: phase === 'ready' ? 0 : 2.2 }
    )
    gsap.fromTo(q('[data-sub]'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, delay: phase === 'ready' ? 0.35 : 2.6 })
  }, [shown, phase])

  const s = scenes[shown]

  return (
    <div className={styles.hud} ref={root}>
      <div className={styles.top} data-hud>
        <span className={styles.sitetitle}>DOOMSDAY</span>
         <div className={styles.countdown} data-hud>
          <div className={styles.countdownHeading}>DOOMSDAY IS COMING</div>

          <div className={styles.countdownTimer}>
            {[
              ['months', 'MONTHS'],
              ['days', 'DAYS'],
              ['hours', 'HOURS'],
              ['minutes', 'MINUTES'],
              ['seconds', 'SECONDS'],
            ].map(([key, label]) => (
              <div className={styles.timeUnit} key={key}>
                <span className={styles.timeValue}>
                  {countdown[key]}
                </span>
                <span className={styles.timeLabel}>{label}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      <div className={styles.bottom}>
        <div>
          <div className={styles.title} ref={wrap}>
            {s.title.split(' ').map((word, w) => (
              <span className={styles.word} key={w}>
                {word.split('').map((c, i) => (
                  <span className={styles.ch} data-ch key={i}>
                    {c}
                  </span>
                ))}
              </span>
            ))}
            <p className={styles.sub} data-sub>{s.sub}</p>
          </div>
        </div>

        <div className={styles.controls} data-hud>
          <div className={styles.count}>
            <b>{pad(active + 1)}</b>
            <span> / {pad(N)}</span>
          </div>
          <div className={styles.dots}>
            {scenes.map((sc, i) => (
              <button
                key={sc.id}
                className={i === active ? styles.dotOn : ''}
                onClick={() => goScene(i)}
                aria-label={`Scene ${i + 1}`}
              />
            ))}
          </div>
          <div className={styles.arrows}>
            <button className={styles.btn} onClick={prev} aria-label="Previous">←</button>
            <button className={styles.btn} onClick={next} aria-label="Next">→</button>
          </div>

        </div>
      </div>
    </div>
  )
}