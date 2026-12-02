import { useState } from 'react'
import { img } from '../data/scenes'

// Mobile gets a lighter 900px file, desktop 1800px. If the image fails,
// it unmounts and the scene's gradient shows instead.
export default function Photo({ scene, eager }) {
  const [ok, setOk] = useState(true)
  if (!ok) return null
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={img(scene.id, 900)} />
      <img
        src={img(scene.id, 1800)}
        alt={scene.alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setOk(false)}
      />
    </picture>
  )
}
