import { formatHex, clampChroma } from 'culori'
import type { Oklch } from 'culori'

export function randomSeed(): string {
  const h = Math.random() * 360
  const l = 0.46 + Math.random() * 0.16
  const c = 0.17 + Math.random() * 0.11
  const color: Oklch = { mode: 'oklch', l, c, h }
  return formatHex(clampChroma(color, 'oklch')) ?? '#2563eb'
}
