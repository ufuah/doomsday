import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useStore } from './store'
import Background from '../src/components/Background'
import Carousel from '../src/components/Carousel'
import Hud from '../src/components/Hud'
import app from '../styles/App.module.css'
import fx from '../styles/Fx.module.css'
import intro from '../styles/Intro.module.css'

export default function App() {
  const root = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .from('[data-ln]', { opacity: 0, yPercent: 60, filter: 'blur(14px)', letterSpacing: '1em', duration: 1.8, stagger: 0.5, ease: 'power3.out' }, 0.3)
        .add(() => useStore.getState().setPhase('intro'), 1.4)
        .to('[data-bar]', { height: 'var(--bar)', duration: 2, ease: 'power3.inOut' }, 1.6)
        .to('[data-curtain]', { autoAlpha: 0, duration: 2.4, ease: 'power2.inOut' }, 2.2)
        .to('[data-intro]', { autoAlpha: 0, duration: 1, ease: 'power2.in' }, 2.6)
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div className={app.app} ref={root}>
      <Background />
      <Carousel />

      <div className={`${fx.fx} ${fx.vignette}`} />
      <div className={`${fx.fx} ${fx.scan}`} />
      <div className={`${fx.fx} ${fx.grain}`} />

      <Hud />

      <div className={`${intro.bar} ${intro.top}`} data-bar />
      <div className={`${intro.bar} ${intro.bottom}`} data-bar />

      <div className={intro.curtain} data-curtain />
      <div className={intro.intro} data-intro>
        <span className={`${intro.ln} ${intro.big}`} data-ln>The Last Archive</span>
        <span className={`${intro.ln} ${intro.small}`} data-ln>Signal recovered · 2026</span>
      </div>
    </div>
  )
}