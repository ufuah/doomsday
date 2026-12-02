// Reads the dominant vivid colour of the active scene image and tweens the
// site theme (--accent-rgb, --tint-rgb) to it. Same-origin /images/* so canvas is safe.
import { useEffect } from 'react'
import gsap from 'gsap'
import { scenes, img } from '../src/data/scenes'

const cache = new Map()
const state = { ar: 43, ag: 217, ab: 107, tr: 6, tg: 16, tb: 10 } // Doom green default
export const theme = state // live colour, read by the embers canvas

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0, s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return [h, s, l]
}

function hslToRgb(h, s, l) {
  const f = (p, q, t) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map((v) => Math.round(v * 255))
}

function dominant(src) {
  if (cache.has(src)) return cache.get(src)
  const p = new Promise((resolve) => {
    const im = new Image()
    im.onload = () => {
      const c = document.createElement('canvas')
      c.width = c.height = 40
      const x = c.getContext('2d', { willReadFrequently: true })
      x.drawImage(im, 0, 0, 40, 40)
      const d = x.getImageData(0, 0, 40, 40).data
      const buckets = new Map()
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2]
        const max = Math.max(r, g, b), min = Math.min(r, g, b)
        const v = max / 255
        if (v < 0.15) continue
        const s = max ? (max - min) / max : 0
        const w = s * s * v + 0.001 // favour vivid, bright pixels
        const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
        const o = buckets.get(key) || { w: 0, r: 0, g: 0, b: 0 }
        o.w += w; o.r += r * w; o.g += g * w; o.b += b * w
        buckets.set(key, o)
      }
      let best = null
      for (const o of buckets.values()) if (!best || o.w > best.w) best = o
      resolve(best && best.w > 0.01 ? [best.r / best.w, best.g / best.w, best.b / best.w] : null)
    }
    im.onerror = () => resolve(null)
    im.src = src
  })
  cache.set(src, p)
  return p
}

function paint() {
  const root = document.documentElement.style
  root.setProperty('--accent-rgb', `${state.ar | 0}, ${state.ag | 0}, ${state.ab | 0}`)
  root.setProperty('--tint-rgb', `${state.tr | 0}, ${state.tg | 0}, ${state.tb | 0}`)
}

export default function useImageTheme(activeIndex) {
  useEffect(() => {
    let dead = false
    const scene = scenes[activeIndex]
    if (!scene) return
    dominant(img(scene.id, 900)).then((rgb) => {
      if (dead || !rgb) return
      const [h, s] = rgbToHsl(...rgb)
      const [ar, ag, ab] = hslToRgb(h, Math.max(s, 0.75), 0.55) // punchy accent
      const [tr, tg, tb] = hslToRgb(h, Math.min(s, 0.5), 0.05) // deep tinted black
      gsap.to(state, { ar, ag, ab, tr, tg, tb, duration: 1.4, ease: 'power2.inOut', onUpdate: paint, overwrite: true })
    })
    return () => { dead = true }
  }, [activeIndex])
}