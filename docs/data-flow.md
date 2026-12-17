# Data Flow

## Full request cycle

```
1. User submits brief in ConversationTerminal
       │
       ▼
2. ConversationTerminal.handleSubmit()
   - Sets streamingBrief (shows echo in terminal while in-flight)
   - Calls onSend(brief) → useConversation.send(brief)
       │
       ▼
3. useConversation.send(brief)
   - Aborts any in-flight request (AbortController)
   - Sets status → 'loading'
   - Builds history from turnsRef.current
   - POST /api/suggest { brief, history[] }
       │
       ▼
4. POST /api/suggest (server)
   - Validates body
   - Truncates brief to 500 chars
   - Builds messages[] = [...history, { role: 'user', content: brief }]
   - Calls streamObject(gpt-4o-mini, DesignSystemSchema, messages[])
   - Returns result.toTextStreamResponse()
       │
       ▼ streaming chunks
5. useConversation — reader.read() loop
   - Sets status → 'streaming' on first chunk
   - accumulated += decoded chunk
   - extractPartialSeeds(accumulated) → setPartialSeeds
       │                                       │
       │                                       ▼
       │                               ConversationTerminal
       │                               StreamingBlock shows:
       │                               - primary swatch (as soon as hex[0] arrives)
       │                               - secondary swatch (hex[1])
       │                               - neutral swatch (hex[2])
       │
       ▼ [stream ends]
6. parseDesignSystem(accumulated) → DesignSystem
   - Creates ConversationTurn { id, brief, system, timestamp }
   - turnsRef.current = [...turnsRef.current, turn]
   - setTurns(turnsRef.current)
   - setStatus('done')
       │
       ▼
7. HexApp effects
   - currentSystem changes → setPinnedTurnId(null) + setSeeds(new colors)
   - useMultiPalette(seeds) recomputes → new OKLCH scales
       │
       ▼
8. UI re-renders
   - ConversationTerminal: streamingBrief clears, TurnBlock appears
   - ColorSystemPanel: new palette rendered
   - TypographyPanel: font specimen updates
   - MotionPanel: spring preset may change
   - ComponentPreview: live mock updates (fonts, radius, spring)
   - ExportPanel: new token output
```

## Partial seed extraction timing

The three hex values in the JSON stream appear early because `DesignSystemSchema` places `primary`, `secondary`, `neutral` as fields 3, 4, 5 — right after `strategy` and `commentary`. The AI SDK streams field-by-field for structured objects, so color data arrives within the first 20-30% of the total stream.

```
Stream chunk timeline (approximate):
  0%   { "strategy": "Precision-first...
  5%   "commentary": "Deep navy anchors...
  15%  "primary": { "hex": "#1e3a5f",    ← primary swatch appears
  20%  "secondary": { "hex": "#5b4fcf",  ← secondary swatch appears  
  25%  "neutral": { "hex": "#374151",    ← neutral swatch appears
  ...  typography, spacing, motion, radius...
  100% }
```

## Seeds → palette derivation

Seeds are plain hex strings (`#1e3a5f`). The palette computation is a pure synchronous function that runs on every seeds change:

```
seeds (MultiSeeds)
  │
  ├── useMultiPalette(seeds)
  │     ├── usePalette(primary)   → { lightScale, darkScale, contrastMatrix }
  │     ├── usePalette(secondary) → { lightScale, darkScale, contrastMatrix }
  │     └── usePalette(neutral)   → { lightScale, darkScale, contrastMatrix }
  │
  └── palette (UseMultiPaletteResult)
        ├── → ColorSystemPanel (swatches)
        ├── → ComponentPreview (preview vars)
        └── → ExportPanel (token generation)
```

The color computation is **entirely client-side and synchronous** — no API call, no async. `usePalette` calls `generateScale` and `generateDarkScale` from culori, which are pure functions.

## Export data flow

```
effectiveSystem (DesignSystem)
seeds (MultiSeeds)
palette (UseMultiPaletteResult)
  │
  └── ExportPanel
        ├── activeTab ('css' | 'tailwind' | 'tailwind-v4' | 'figma' | 'style-dictionary' | 'cdn')
        └── output() → lib/export.ts formatters
              ├── formatCSS(seeds, palette, system)
              ├── formatTailwind(seeds, palette, system)
              ├── formatTailwindV4(seeds, palette, system)
              ├── formatFigma(seeds, palette, system)
              ├── formatStyleDictionary(seeds, palette, system)
              └── formatCDN(system)   ← Google Fonts <link> tags
```

All export generation happens client-side. The `/api/css` route is a separate CDN-friendly endpoint (GET, cacheable) that generates CSS from URL params — it's used for the CDN export tab, not for the main UI.

## Conversation history encoding

```
turns[]  (ConversationTurn[])
  │
  └── buildHistory(turns)
        ├── turn[0].brief       → { role: 'user',      content: brief }
        ├── turn[0].commentary  → { role: 'assistant', content: commentary }
        ├── turn[1].brief       → { role: 'user',      content: brief }
        ├── turn[1].commentary  → { role: 'assistant', content: commentary }
        └── ...
  │
  └── POST /api/suggest { brief, history: [...] }
```

The server enforces `.slice(-MAX_HISTORY_TURNS * 2)` to keep the last 10 turns regardless of how many are in the client array.
