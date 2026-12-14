import type { Transition } from 'framer-motion'

type SpringTransition = Transition & {
  type: 'spring'
  stiffness: number
  damping: number
  mass: number
}

/**
 * Named spring presets for Framer Motion.
 * Tune values at https://josegabrielcruz.github.io/settle/
 *
 * Damping ratio ζ = d / (2√(k·m)):
 *   ζ < 0.6  → bouncy / springy
 *   ζ ≈ 1    → natural / responsive  (most UI)
 *   ζ > 1    → overdamped / heavy
 */
export const SPRING = {
  /** ζ ≈ 1.0 — modals, drawers, standard reveals */
  default: { type: 'spring', stiffness: 170, damping: 26, mass: 1 },
  /** ζ ≈ 1.3 — large panels, background elements */
  gentle:  { type: 'spring', stiffness: 100, damping: 26, mass: 1 },
  /** ζ ≈ 0.45 — badge pops, chip entrances, playful microinteractions */
  wobbly:  { type: 'spring', stiffness: 180, damping: 12, mass: 1 },
  /** ζ ≈ 1.1 — buttons, toggles, quick selections */
  stiff:   { type: 'spring', stiffness: 210, damping: 20, mass: 1 },
  /** ζ ≈ 2.8 — slow, deliberate; full-page transitions */
  slow:    { type: 'spring', stiffness: 280, damping: 60, mass: 1 },
  /** ζ ≈ 0.32 — maximum bounce; use sparingly */
  bouncy:  { type: 'spring', stiffness: 400, damping: 10, mass: 1 },
} as const satisfies Record<string, SpringTransition>

/** Bezier arrays for Framer Motion `ease` or CSS `cubic-bezier()`. */
export const EASE = {
  outExpo:    [0.16, 1,     0.3,   1    ] as const,
  outQuart:   [0.25, 1,     0.5,   1    ] as const,
  outBack:    [0.175, 0.885, 0.32, 1.275] as const,
  anticipate: [0.38, -0.4,  0.54,  1.25 ] as const,
} as const
