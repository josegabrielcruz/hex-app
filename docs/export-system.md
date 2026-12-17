# Export System

## Overview

hex generates six export formats from the same `DesignSystem` + `palette` data. All generation happens client-side in `src/lib/export.ts` — no API call required.

## Input data

```ts
seeds:   MultiSeeds              // { primary, secondary, neutral } hex strings
palette: UseMultiPaletteResult   // { primary, secondary, neutral } → lightScale, darkScale
system:  DesignSystem            // typography, spacing, motion, radius
```

## Formats

### CSS custom properties (`css`)

```css
:root {
  /* Color scales — 11 stops × 3 scales */
  --color-primary-50:   oklch(97.5% 0.006 220.3);
  --color-primary-100:  oklch(95.0% 0.012 220.3);
  /* ... */
  --color-primary-950:  oklch(15.5% 0.045 220.3);

  /* Typography */
  --font-display: 'Space Grotesk', sans-serif;
  --font-body:    'Inter', sans-serif;
  --font-mono:    'JetBrains Mono', monospace;

  /* Type scale (computed from scaleRatio) */
  --text-xs:  0.75rem;
  --text-sm:  0.875rem;
  /* ... */

  /* Spacing */
  --space-1:  4px;
  --space-2:  8px;
  /* ... */

  /* Motion */
  --spring-stiffness: 210;
  --spring-damping:   20;
  --spring-mass:      1;

  /* Radius */
  --radius-sm:   4px;
  --radius-base: 8px;
  --radius-lg:   12px;
  --radius-full: 9999px;
}
```

Color values are output as OKLCH, matching the `/api/css` endpoint output.

### Tailwind v3 (`tailwind`)

A `tailwind.config.js` `extend` block:

```js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          50:  'oklch(97.5% 0.006 220.3)',
          100: 'oklch(95.0% 0.012 220.3)',
          // ... 11 stops
        },
        secondary: { ... },
        neutral: { ... },
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        body:    ['Inter', 'sans-serif'],
        mono:    ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        sm:   '4px',
        base: '8px',
        lg:   '12px',
        full: '9999px',
      },
    },
  },
}
```

### Tailwind v4 (`tailwind-v4`)

An `@theme` block for Tailwind v4's CSS-first config:

```css
@theme {
  --color-primary-50:  oklch(97.5% 0.006 220.3);
  /* ... */
  --font-family-display: 'Space Grotesk';
  --radius-sm: 4px;
}
```

### Figma tokens (`figma`)

JSON compatible with [Figma Token Studio](https://tokens.studio/):

```json
{
  "color": {
    "primary": {
      "50":  { "$type": "color", "$value": "#f8faff" },
      "600": { "$type": "color", "$value": "#2563eb" }
    }
  },
  "typography": {
    "displayFont": { "$type": "fontFamily", "$value": "Space Grotesk" }
  },
  "spacing": {
    "1": { "$type": "spacing", "$value": "4px" }
  }
}
```

Hex values (not OKLCH) are used for Figma compatibility — Figma doesn't support OKLCH natively.

### Style Dictionary (`style-dictionary`)

[Style Dictionary](https://amzn.github.io/style-dictionary/) format for multi-platform token pipelines:

```json
{
  "color": {
    "primary": {
      "600": {
        "value": "#2563eb",
        "type": "color",
        "attributes": { "step": 600 }
      }
    }
  }
}
```

### CDN font links (`cdn`)

`<link>` tags for the AI-suggested typefaces, ready to paste into a `<head>`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
```

Font weights are selected based on typical design system usage patterns: display fonts include 400–700, body 400–600, mono 400 only.

## ZIP download

The ExportPanel "↓ .zip" button uses `jszip` to bundle all formats into a single archive:

```
design-system.zip
  ├── tokens.css
  ├── tailwind.config.js
  ├── tailwind.css        (v4 @theme block)
  ├── figma-tokens.json
  ├── style-dictionary.json
  └── fonts.html
```
