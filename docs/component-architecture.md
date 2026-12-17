# Component Architecture

## Component tree

```
HexApp (root)
  ├── header
  │     ├── #hex wordmark (visible when briefSection out of view)
  │     ├── save button (visible when turns.length > 0)
  │     └── theme toggle
  │
  ├── main
  │     ├── briefSection
  │     │     ├── AsciiLogo (animated pixel-by-pixel entrance)
  │     │     ├── h1.tagline ("> design thinking partner")
  │     │     ├── LandingHero (pitch + features, hidden after first turn)
  │     │     ├── SavedSystemsPanel
  │     │     ├── ConversationTerminal (primary interaction surface)
  │     │     │     ├── thread (scrollable)
  │     │     │     │     ├── TurnBlock × n (completed turns)
  │     │     │     │     │     ├── promptRow ("> brief")
  │     │     │     │     │     ├── aiContent (amber left border)
  │     │     │     │     │     │     ├── statusRow (∎ complete + ↺ use this)
  │     │     │     │     │     │     ├── seedGrid (primary/secondary/neutral/spring)
  │     │     │     │     │     │     └── commentary
  │     │     │     │     │     └── [StreamingBlock while in-flight]
  │     │     │     ├── inputArea (always visible)
  │     │     │     └── chipsFooter (examples or follow-up chips)
  │     │     └── separator ╌╌╌╌ (visible after first generation)
  │     │
  │     ├── ColorSystemPanel [0x01]
  │     │     ├── ScaleDisplay × 3 (primary/secondary/neutral)
  │     │     │     ├── scaleHeader (name + SeedPicker + AA count)
  │     │     │     └── stopRow (11 ColorStop blocks)
  │     │     └── AccessibilitySection (4 cross-scale contrast pairings)
  │     │
  │     ├── TypographyPanel [0x02] + [0x03]
  │     │     ├── FontSelect × 3 (display/body/mono dropdowns)
  │     │     ├── typeScale (specimen rows, font-loaded)
  │     │     ├── spacingScale (bars)
  │     │     └── RadiusShapes (4 shapes: sm/base/lg/full)
  │     │
  │     ├── MotionPanel [0x04]
  │     │     ├── springCard (preset, ζ, params, copy button, Settle link)
  │     │     ├── MotionDemo (live spring animation, replay button)
  │     │     ├── durationScale (5 duration stops with recommended markers)
  │     │     └── bezierSection (4 easing curve SVGs with copy)
  │     │
  │     ├── ComponentPreview [0x05]
  │     │     ├── light/dark toggle
  │     │     └── canvas (card, form, skeleton — all using generated fonts/radius/spring)
  │     │
  │     └── ExportPanel [0x06]
  │           ├── format tabs (css/tailwind/tailwind-v4/figma/style-dictionary/cdn)
  │           ├── code block (syntax-highlighted, scrollable)
  │           └── copy + download buttons
  │
  └── FloatingPrompt (fixed bottom, appears when briefSection out of view)
```

## Component responsibilities

### `HexApp`
Root orchestrator. Owns: `seeds`, `pinnedTurnId`. Derives: `effectiveSystem`, `activeSystemId`, `palette`. Connects `useConversation`, `useMultiPalette`, `useSavedSystems`. All child panels receive `effectiveSystem` or `palette` — never the raw `turns[]`.

### `ConversationTerminal`
Owns: local `brief` input state, `streamingBrief` (in-flight echo). Stateless relative to conversation history — receives `turns[]`, `status`, `partialSeeds`, `error` as props. Calls `onSend`, `onClear`, `onRestoreTurn` upward.

### `TurnBlock` / `StreamingBlock`
Pure display components. `TurnBlock` renders a completed turn; `StreamingBlock` renders the in-flight turn during `loading`/`streaming`. Neither holds state.

### `ColorSystemPanel`
Locally owns: `mode` (light/dark scale toggle). Receives `seeds` + `palette` + `onSeedChange`. Calls `passingPairs` and `contrastRatio` for accessibility display — these are pure functions called inline, not hooks.

### `TypographyPanel`
Locally owns: `displayFont`, `bodyFont`, `monoFont` overrides (initially from AI suggestion, editable). Loads Google Fonts via `<link>` injection in a `useEffect`. The font overrides are intentionally **not** propagated back to HexApp — they're a local display preference, not part of the saved/exported system.

### `ComponentPreview`
Receives `typography`, `radius`, `springPreset` in addition to `palette`. Computes CSS custom properties from these and injects them onto the canvas `div` — the preview components use `var(--preview-*)` tokens throughout.

### `FloatingPrompt`
No state except the brief input. Appears/disappears based on `briefInView` in HexApp via `AnimatePresence`. Calls `onSend` and `onScrollToTerminal` — the scroll callback is a ref to `briefRef.scrollIntoView`.

## Naming convention

Components are named exports (no default exports). Files follow `ComponentName/index.tsx` + `ComponentName.module.css`. CSS Modules are co-located with their component.

## Shared utilities

| File | Used by |
|---|---|
| `lib/springs.ts` | Every animated component |
| `styles/tokens.css` | Every component via CSS custom properties |
| `lib/ai/schema.ts` | HexApp, ExportPanel, all panels receiving `DesignSystem` |
