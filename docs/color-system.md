# Color System

## Why OKLCH

hex uses **OKLCH** (Oklch Lightness Chroma Hue) as the working color space for scale generation, rather than HSL or HSB.

**The problem with HSL:** A hue rotation in HSL produces colors with wildly different perceived brightness. Yellow at 60° HSL `l: 50%` looks almost white; blue at 240° looks very dark. A "50% lightness" scale generated in HSL is not perceptually uniform — adjacent stops can appear to jump in brightness.

**OKLCH is perceptually uniform:** It was designed so equal steps in `L` (lightness) correspond to equal steps in perceived brightness, regardless of hue. This means a scale generated in OKLCH produces smooth, predictable gradients where every stop looks like a coherent step in the progression.

Additional benefits:
- `H` (hue) can be rotated without affecting perceived lightness
- `C` (chroma) can be scaled to control saturation while preserving hue and lightness
- Naturally handles wide-gamut P3 colors (`clampChroma` degrades gracefully to sRGB)

## Scale generation

`src/lib/palette.ts` generates an 11-stop scale from a single seed hex color.

### The SCALE definition

```ts
const SCALE = [
  { step: 50,  l: 0.975, cFactor: 0.05 },
  { step: 100, l: 0.950, cFactor: 0.10 },
  { step: 200, l: 0.900, cFactor: 0.20 },
  { step: 300, l: 0.825, cFactor: 0.40 },
  { step: 400, l: 0.720, cFactor: 0.65 },
  { step: 500, l: 0.620, cFactor: 0.90 },
  { step: 600, l: 0.520, cFactor: 1.00 },  // ← peak chroma (seed neighborhood)
  { step: 700, l: 0.415, cFactor: 0.90 },
  { step: 800, l: 0.315, cFactor: 0.75 },
  { step: 900, l: 0.220, cFactor: 0.55 },
  { step: 950, l: 0.155, cFactor: 0.40 },
]
```

- **`l`** — target OKLCH lightness for this stop (0 = black, 1 = white)
- **`cFactor`** — multiplier applied to the seed's chroma. Step 600 uses `cFactor: 1.0` (full seed chroma). Lighter stops reduce chroma toward white; darker stops reduce chroma toward black.

### Algorithm

```ts
export function generateScale(seedHex: string): TokenScale {
  const seed = toOklch(parse(seedHex))
  const { c: seedC, h: seedH } = seed

  return SCALE.map(({ step, l, cFactor }) => {
    const targetC = Math.max(0, seedC * cFactor)
    const raw = { mode: 'oklch', l, c: targetC, h: seedH }
    const clamped = clampChroma(raw, 'oklch')  // degrades out-of-gamut to sRGB boundary
    return {
      step,
      hex: formatHex(clamped),
      oklch: { l: clamped.l, c: clamped.c, h: clamped.h },
      cssOklch: `oklch(${l*100}% ${c} ${h})`,
      outOfGamut: clamped.c < targetC - 0.001,  // flagged but not blocked
    }
  })
}
```

The seed's **hue (`H`)** is preserved exactly across all 11 stops. Only lightness and chroma change. This is what makes OKLCH scales feel cohesive — the color always "feels like" the seed, just lighter or darker.

`clampChroma` handles colors whose full chroma is outside the sRGB gamut by reducing chroma until the color falls on the sRGB boundary. The `outOfGamut` flag is set so the UI can indicate when P3 colors are being displayed.

## Dark scale

`src/lib/darkScale.ts` generates a mirrored scale for dark mode. The dark scale uses a different L curve:

- Steps are numbered identically (50 → 950) but mapped inversely — step 50 is near-black in dark mode, step 950 is near-white.
- Chroma factoring follows the same curve, so the dark palette has the same vibrancy profile as the light palette.

This means components can use the same step number (e.g., step 700 for primary text, step 50 for backgrounds) and get correct results in both light and dark mode.

## Harmony suggestions

`src/lib/harmony.ts` offers three secondary palette suggestions based on OKLCH hue rotation:

```ts
complementary(hex)  → rotateHue(hex, 180)   // opposite hue
analogous(hex)      → rotateHue(hex, 30)    // nearby hue
triadic(hex)        → rotateHue(hex, 120)   // 120° apart
```

```ts
export function neutralFromPrimary(hex: string): string {
  // Takes the primary's hue, sets l=0.5, c=0.028 → a low-chroma neutral
  // that shares the primary's warm/cool personality
  const neutral: Oklch = { mode: 'oklch', l: 0.5, c: 0.028, h: primaryHue }
  return formatHex(clampChroma(neutral, 'oklch'))
}
```

The AI uses `neutralFromPrimary`'s design principle (matching hue at low chroma ≤ 0.03) as guidance when selecting neutral seeds, ensuring the generated neutral is harmonically related to the primary even at near-grey chroma levels.

## Contrast matrix

`src/lib/contrast.ts` computes WCAG 2.1 relative luminance:

```ts
function relativeLuminance(hex: string): number {
  // linearize RGB channels, then: 0.2126R + 0.7152G + 0.0722B
}

export function contrastRatio(hex1: string, hex2: string): number {
  return (lighter + 0.05) / (darker + 0.05)
}
```

`buildContrastMatrix` returns every pair from a scale's 11 stops. `passingPairs` filters to AA (≥ 4.5:1), AALarge (≥ 3.0:1), or AAA (≥ 7.0:1).

The `ColorSystemPanel` uses `buildContrastMatrix` per scale to show the AA pair count, and `AccessibilitySection` runs `contrastRatio` directly on cross-scale pairs (primary text on neutral background) to show the 4 most practically important pairings.
