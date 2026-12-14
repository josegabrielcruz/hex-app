import { converter, parse } from 'culori'
import type { ColorStop, ContrastPair, ScaleStep } from '@/types'

const toRgb = converter('rgb')

function linearize(c: number): number {
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function relativeLuminance(hex: string): number {
  const rgb = toRgb(parse(hex))
  if (!rgb) throw new Error(`contrast: invalid color "${hex}"`)
  return 0.2126 * linearize(rgb.r ?? 0) + 0.7152 * linearize(rgb.g ?? 0) + 0.0722 * linearize(rgb.b ?? 0)
}

export function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1)
  const l2 = relativeLuminance(hex2)
  const lighter = Math.max(l1, l2)
  const darker  = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function checkContrast(fgStep: ScaleStep, fgHex: string, bgStep: ScaleStep, bgHex: string): ContrastPair {
  const ratio = contrastRatio(fgHex, bgHex)
  return {
    fgStep, bgStep,
    ratio: Math.round(ratio * 100) / 100,
    passAA:      ratio >= 4.5,
    passAALarge: ratio >= 3.0,
    passAAA:     ratio >= 7.0,
  }
}

export function buildContrastMatrix(stops: ColorStop[]): ContrastPair[] {
  const pairs: ContrastPair[] = []
  for (const fg of stops) {
    for (const bg of stops) {
      if (fg.step === bg.step) continue
      pairs.push(checkContrast(fg.step, fg.hex, bg.step, bg.hex))
    }
  }
  return pairs
}

export function passingPairs(matrix: ContrastPair[], level: 'AA' | 'AALarge' | 'AAA' = 'AA'): ContrastPair[] {
  const key = level === 'AA' ? 'passAA' : level === 'AALarge' ? 'passAALarge' : 'passAAA'
  return matrix.filter(p => p[key])
}
