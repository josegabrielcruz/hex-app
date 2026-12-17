# System Architecture

## Overview

hex is a Next.js application with three distinct layers: a React client that owns UI state and streaming assembly, a server-side API route that proxies to OpenAI, and a pure-function color engine that runs entirely in the browser.

```
┌─────────────────────────────────────────────────────────────┐
│  Browser                                                     │
│                                                              │
│  HexApp (root state: seeds, pinnedTurnId)                   │
│    ├── useConversation (turns[], streaming)                  │
│    ├── useMultiPalette (OKLCH scales, runs client-side)      │
│    └── UI panels (ColorSystem, Typography, Motion, Export)   │
│                                                              │
│  Streaming fetch ──────────────────────────────────────────┐ │
└───────────────────────────────────────────────────────────┼─┘
                                                            │
┌─────────────── Next.js Edge-compatible Route ─────────────┼─┐
│  POST /api/suggest                                         │ │
│    ├── Validates request body                              │ │
│    ├── Builds messages[] from brief + history             │ │
│    └── streamObject(gpt-4o-mini, DesignSystemSchema) ─────┘ │
└─────────────────────────────────────────────────────────────┘
                                                            │
┌─────────────── OpenAI ─────────────────────────────────────┐
│  Structured output stream (JSON, constrained by Zod schema) │
└─────────────────────────────────────────────────────────────┘
```

## Key layers

### Client — `src/`

| Path | Role |
|---|---|
| `components/HexApp/` | Root orchestrator; owns seeds, pinnedTurnId, effectiveSystem |
| `hooks/useConversation.ts` | Manages turn history, streaming state, AbortController |
| `hooks/useMultiPalette.ts` | Derives OKLCH scales from seeds; pure, synchronous |
| `hooks/useSavedSystems.ts` | localStorage persistence for saved systems |
| `lib/palette.ts` | 11-stop OKLCH scale generation |
| `lib/darkScale.ts` | Dark-mode scale variant |
| `lib/harmony.ts` | Complementary/analogous/triadic hue rotation |
| `lib/contrast.ts` | WCAG relative luminance + contrast ratio |
| `lib/export.ts` | Token serializers: CSS vars, Tailwind, Figma, Style Dictionary |
| `lib/ai/schema.ts` | Zod schema — `DesignSystemSchema` |
| `lib/ai/parseResponse.ts` | Stream accumulator, partial seed extractor, FALLBACK |
| `lib/ai/prompt.ts` | SYSTEM_PROMPT constant |

### Server — `src/app/api/`

| Route | Method | Purpose |
|---|---|---|
| `/api/suggest` | POST | Streams a `DesignSystem` from OpenAI |
| `/api/css` | GET | Generates a CSS custom-property stylesheet from seed colors |
| `/api/og` | GET | Generates an Open Graph image with Satori + @vercel/og |

### No database

hex has no persistence layer. Saved systems live in `localStorage`. The conversation history is in-memory, cleared on page refresh.

## Data boundary

The `OPENAI_API_KEY` environment variable is **server-side only** — it is never bundled into the client. The browser communicates exclusively through `/api/suggest`, which acts as an authenticated proxy. User briefs and conversation history are POST'd as JSON; structured JSON is streamed back.

## Deployment

Deployed on Vercel. The `/api/og` route requires the IBM Plex Mono font file to be bundled at build time:

```ts
// next.config.ts
outputFileTracingIncludes: {
  '/api/og': ['./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff'],
}
```

See [ADR: OG image font bundling] for the rationale.
