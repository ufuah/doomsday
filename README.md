# Doomsday — The Last Archive

Vite + React + Zustand + GSAP, run with Bun.

    bun install
    bun run dev

## Swap imagery
Everything lives in `src/data/scenes.js`. Change `img()` to point at your own
files (e.g. `/images/${id}-${w}.jpg`, w = 900 mobile / 1800 desktop) and drop
them in `public/images/`. A failed image falls back to the scene gradient.

## Controls
Drag / swipe, mouse wheel, arrow keys, dots, arrow buttons, tap a side panel.
