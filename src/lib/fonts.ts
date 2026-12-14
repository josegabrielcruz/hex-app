// Curated font lists — mirrors exactly what's in the AI system prompt

export const DISPLAY_FONTS = [
  'Fraunces', 'Playfair Display', 'Cormorant Garamond', 'Libre Baskerville',
  'Space Grotesk', 'Outfit', 'Sora', 'Plus Jakarta Sans', 'Cabinet Grotesk',
  'Raleway', 'Josefin Sans', 'DM Serif Display', 'General Sans',
] as const

export const BODY_FONTS = [
  'Inter', 'DM Sans', 'Source Sans 3', 'Lato', 'Nunito',
  'Open Sans', 'Manrope', 'Jost', 'Rubik', 'Work Sans', 'Karla', 'Mulish',
] as const

export const MONO_FONTS = [
  'IBM Plex Mono', 'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Geist Mono', 'Roboto Mono',
] as const

export type DisplayFont = (typeof DISPLAY_FONTS)[number]
export type BodyFont    = (typeof BODY_FONTS)[number]
export type MonoFont    = (typeof MONO_FONTS)[number]

/** Build a Google Fonts CSS API v2 URL for a single font family. */
export function googleFontUrl(family: string, weights = '400;500;600;700'): string {
  return `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@${weights}&display=swap`
}

// ─── Type scale math ──────────────────────────────────────────────────────────

export type TypeStep = 'xs' | 'sm' | 'base' | 'md' | 'lg' | 'xl' | '2xl' | '3xl'

const TYPE_STEPS: Array<{ name: TypeStep; exp: number }> = [
  { name: 'xs',   exp: -2 },
  { name: 'sm',   exp: -1 },
  { name: 'base', exp:  0 },
  { name: 'md',   exp:  1 },
  { name: 'lg',   exp:  2 },
  { name: 'xl',   exp:  3 },
  { name: '2xl',  exp:  4 },
  { name: '3xl',  exp:  5 },
]

const BASE_SIZE_PX = 16

export function computeTypeScale(ratio: number): Array<{ name: TypeStep; px: number }> {
  return TYPE_STEPS.map(({ name, exp }) => ({
    name,
    px: Math.round(BASE_SIZE_PX * ratio ** exp * 10) / 10,
  }))
}

// ─── Spacing scale math ───────────────────────────────────────────────────────

const SPACING_MULTIPLIERS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32]

export function computeSpacingScale(baseUnit: 4 | 8): Array<{ multiplier: number; px: number; label: string }> {
  return SPACING_MULTIPLIERS.map(m => ({
    multiplier: m,
    px: baseUnit * m,
    label: `${m}×`,
  }))
}

// Sample text for each type step
export const TYPE_SAMPLES: Record<TypeStep, string> = {
  '3xl':  'Design System',
  '2xl':  'Color, Type, Motion',
  'xl':   'Built for your brand',
  'lg':   'AI-generated design tokens',
  'base': 'The quick brown fox jumps over the lazy dog. Typography shapes the rhythm of every digital experience.',
  'sm':   'Caption text · 400 weight · supplementary information',
  'xs':   'metadata · labels · helper text',
  'md':   'Primary body text — readable, comfortable, honest',
}
