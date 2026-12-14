import { converter, formatHex, parse, clampChroma } from 'culori'
import type { Oklch } from 'culori'
import type { ColorStop, ScaleStep, TokenScale } from '@/types'

const toOklch = converter('oklch')

const DARK_SCALE: Array<{ step: ScaleStep; l: number; cFactor: number }> = [
  { step: 50,  l: 0.080, cFactor: 0.12 },
  { step: 100, l: 0.115, cFactor: 0.18 },
  { step: 200, l: 0.165, cFactor: 0.28 },
  { step: 300, l: 0.230, cFactor: 0.42 },
  { step: 400, l: 0.310, cFactor: 0.58 },
  { step: 500, l: 0.420, cFactor: 0.78 },
  { step: 600, l: 0.530, cFactor: 0.92 },
  { step: 700, l: 0.640, cFactor: 1.00 },
  { step: 800, l: 0.750, cFactor: 0.88 },
  { step: 900, l: 0.860, cFactor: 0.60 },
  { step: 950, l: 0.940, cFactor: 0.30 },
]

function toCssOklch(l: number, c: number, h: number): string {
  return `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(4)} ${h.toFixed(1)})`
}

export function generateDarkScale(seedHex: string, name = 'primary', p3Mode = false): TokenScale {
  const parsed = parse(seedHex)
  if (!parsed) throw new Error(`generateDarkScale: invalid color "${seedHex}"`)

  const seed = toOklch(parsed)
  if (!seed || seed.l === undefined || seed.c === undefined || seed.h === undefined) {
    throw new Error(`generateDarkScale: could not convert "${seedHex}" to OKLCH`)
  }

  const { c: seedC, h: seedH } = seed

  const stops: ColorStop[] = DARK_SCALE.map(({ step, l, cFactor }) => {
    const targetC = Math.max(0, seedC * cFactor)
    const raw: Oklch = { mode: 'oklch', l, c: targetC, h: seedH }
    const clamped = clampChroma(raw, 'oklch')

    const cl_c = clamped.l ?? l
    const cc_c = clamped.c ?? targetC

    const cl = p3Mode ? l : cl_c
    const cc = p3Mode ? targetC : cc_c
    const ch = clamped.h ?? seedH
    const outOfGamut = p3Mode && cc_c < targetC - 0.001

    return {
      step,
      hex: formatHex(clamped) ?? '#000000',
      oklch: { l: cl, c: cc, h: ch },
      cssOklch: toCssOklch(cl, cc, ch),
      outOfGamut,
    }
  })

  return { seed: seedHex, name, stops }
}
