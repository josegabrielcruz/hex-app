import { z } from 'zod'

const HEX_REGEX = /^#[0-9a-f]{6}$/i

const ColorSuggestion = z.object({
  hex:       z.string().regex(HEX_REGEX, 'Must be a 6-digit hex color'),
  reasoning: z.string().max(200),
})

export const DesignSystemSchema = z.object({
  strategy: z.string().max(400),
  commentary: z.string().max(1000),

  primary:   ColorSuggestion,
  secondary: ColorSuggestion,
  neutral:   ColorSuggestion,

  typography: z.object({
    displayFont: z.string().max(60),
    bodyFont:    z.string().max(60),
    monoFont:    z.string().max(60),
    scaleRatio:  z.enum(['minor-third', 'major-third', 'perfect-fourth', 'golden']),
    reasoning:   z.string().max(200),
  }),

  spacing: z.object({
    baseUnit: z.union([z.literal(4), z.literal(8)]),
    density:  z.enum(['compact', 'comfortable', 'spacious']),
  }),

  motion: z.object({
    springPreset:  z.enum(['default', 'gentle', 'wobbly', 'stiff', 'slow', 'bouncy']),
    durationScale: z.enum(['fast', 'base', 'slow']),
    reasoning:     z.string().max(200),
  }),

  radius: z.enum(['none', 'subtle', 'standard', 'rounded', 'pill']),
})

export type DesignSystem = z.infer<typeof DesignSystemSchema>

// ─── Lookup tables ────────────────────────────────────────────────────────────

export const RADIUS_VALUES: Record<DesignSystem['radius'], { sm: number; base: number; lg: number; full: number }> = {
  none:     { sm:  0, base:  0, lg:  0,  full: 9999 },
  subtle:   { sm:  2, base:  4, lg:  6,  full: 9999 },
  standard: { sm:  4, base:  8, lg: 12,  full: 9999 },
  rounded:  { sm:  8, base: 12, lg: 16,  full: 9999 },
  pill:     { sm: 20, base: 24, lg: 32,  full: 9999 },
}

export const SCALE_RATIO_VALUES: Record<DesignSystem['typography']['scaleRatio'], number> = {
  'minor-third':    1.200,
  'major-third':    1.250,
  'perfect-fourth': 1.333,
  'golden':         1.618,
}
