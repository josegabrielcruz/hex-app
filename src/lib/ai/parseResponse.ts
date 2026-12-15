import type { DesignSystem } from './schema'
import type { MultiSeeds } from '@/types'

const HEX_RE = /^#[0-9a-f]{6}$/i

const FALLBACK_SEEDS: MultiSeeds = {
  primary:   '#2563eb',
  secondary: '#7c3aed',
  neutral:   '#374151',
}

const FALLBACK: DesignSystem = {
  strategy:   'Modern professional product',
  commentary: "that doesn't look like a brand description — try something like 'a bold fintech app for Gen Z' or describe your product's personality and i'll build from there.",
  primary:    { hex: '#2563eb', reasoning: 'default blue' },
  secondary:  { hex: '#7c3aed', reasoning: 'default violet' },
  neutral:    { hex: '#374151', reasoning: 'default gray' },
  typography: { displayFont: 'Space Grotesk', bodyFont: 'Inter', monoFont: 'IBM Plex Mono', scaleRatio: 'major-third', reasoning: 'versatile defaults' },
  spacing:    { baseUnit: 8, density: 'comfortable' },
  motion:     { springPreset: 'default', durationScale: 'base', reasoning: 'balanced defaults' },
  radius:     'standard',
}

function isValidHex(v: string): boolean {
  return HEX_RE.test(v)
}

/** Extract seeds from a streamed or complete response, with per-field fallbacks. */
export function extractSeeds(system: DesignSystem): MultiSeeds {
  return {
    primary:   isValidHex(system.primary.hex)   ? system.primary.hex   : FALLBACK_SEEDS.primary,
    secondary: isValidHex(system.secondary.hex) ? system.secondary.hex : FALLBACK_SEEDS.secondary,
    neutral:   isValidHex(system.neutral.hex)   ? system.neutral.hex   : FALLBACK_SEEDS.neutral,
  }
}

/**
 * Parse a completed streaming response body into a DesignSystem.
 * Falls back to defaults on any parse or validation failure.
 */
export function parseDesignSystem(raw: string): DesignSystem {
  try {
    const parsed = JSON.parse(raw) as DesignSystem
    // Basic runtime sanity check on required fields
    if (
      typeof parsed.strategy !== 'string' ||
      typeof parsed.primary?.hex !== 'string' ||
      !isValidHex(parsed.primary.hex)
    ) {
      return FALLBACK
    }
    return parsed
  } catch {
    return FALLBACK
  }
}

/** Regex-extract hex values as they appear mid-stream — for progressive color preview. */
export function extractPartialSeeds(accumulatedText: string): Partial<MultiSeeds> {
  const seeds: Partial<MultiSeeds> = {}

  // Match the first three hex values in document order: primary, secondary, neutral
  const matches = [...accumulatedText.matchAll(/"hex"\s*:\s*"(#[0-9a-f]{6})"/gi)]

  if (matches[0]) seeds.primary   = matches[0][1]
  if (matches[1]) seeds.secondary = matches[1][1]
  if (matches[2]) seeds.neutral   = matches[2][1]

  return seeds
}
