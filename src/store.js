import { create } from 'zustand'
import { scenes } from './data/scenes'

export const N = scenes.length
export const mod = (i) => ((i % N) + N) % N

// `index` is unbounded so the cylinder always spins the short way round.
// Active scene = mod(index).

export const useStore = create((set, get) => ({
  index: 0,
  phase: 'boot', // boot → intro → ready
  setPhase: (phase) => set({ phase }),
  goTo: (index) => get().phase === 'ready' && set({ index }),
  next: () => get().goTo(get().index + 1),
  prev: () => get().goTo(get().index - 1),
  // jump to scene i via the shortest path
  goScene: (i) => {
    const { index } = get()
    const half = Math.floor(N / 2)
    const diff = ((((i - mod(index)) % N) + N + half) % N) - half
    if (diff) get().goTo(index + diff)
  },
}))
