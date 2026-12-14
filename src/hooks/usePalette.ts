'use client'

import { useMemo, useState, useEffect } from 'react'
import { generateScale } from '@/lib/palette'
import { generateDarkScale } from '@/lib/darkScale'
import { buildContrastMatrix } from '@/lib/contrast'
import type { ContrastPair, TokenScale } from '@/types'

const FALLBACK_SEED = '#2563eb'

export interface UsePaletteResult {
  lightScale: TokenScale
  darkScale: TokenScale
  contrastMatrix: ContrastPair[]
  isValid: boolean
}

export function usePalette(seedHex: string, name = 'primary', p3Mode = false): UsePaletteResult {
  // Debounce — color picker fires ~60 events/sec while dragging
  const [settled, setSettled] = useState(seedHex)
  useEffect(() => {
    const id = setTimeout(() => setSettled(seedHex), 120)
    return () => clearTimeout(id)
  }, [seedHex])

  const { lightScale, darkScale, isValid } = useMemo(() => {
    try {
      return {
        lightScale: generateScale(settled, name, p3Mode),
        darkScale:  generateDarkScale(settled, name, p3Mode),
        isValid: true,
      }
    } catch {
      return {
        lightScale: generateScale(FALLBACK_SEED, name, p3Mode),
        darkScale:  generateDarkScale(FALLBACK_SEED, name, p3Mode),
        isValid: false,
      }
    }
  }, [settled, name, p3Mode])

  const contrastMatrix = useMemo(() => buildContrastMatrix(lightScale.stops), [lightScale])

  return { lightScale, darkScale, contrastMatrix, isValid }
}
