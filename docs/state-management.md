# State Management

## Overview

hex has three layers of state: conversation state (managed by `useConversation`), visual display state (managed by `HexApp`), and persistence state (managed by `useSavedSystems`).

## `useConversation` — `src/hooks/useConversation.ts`

The conversation hook is the core stateful unit. It manages the full history of AI turns, the streaming state machine, and all AbortController lifecycle.

### State

```ts
const [turns, setTurns]               // completed turns — the conversation history
const [status, setStatus]             // 'idle' | 'loading' | 'streaming' | 'done' | 'error'
const [partialSeeds, setPartialSeeds] // hex values extracted mid-stream
const [error, setError]               // string | null

const abortRef   // ref to current AbortController — allows in-flight cancellation
const turnsRef   // mirrors turns[] — stable ref for use inside async closures
```

**Why `turnsRef`?** The `send` callback is defined with `useCallback`. If `turns` were read directly inside `send`, it would be stale (captured at callback creation time). `turnsRef.current` is always current because refs are mutable. Every time `setTurns` is called, `turnsRef.current` is updated in the same synchronous block.

### Status transitions

```
idle
 └─► [send()] loading
               └─► [first chunk] streaming
                                  └─► [stream complete] done
                                  └─► [error] error
                                  └─► [abort] idle (silent)
```

`loading` is the interval between `fetch()` being called and the first byte arriving. `streaming` is active once chunks are flowing.

### Turn lifecycle

A `ConversationTurn` is created only when streaming completes successfully:

```ts
const turn: ConversationTurn = {
  id:        `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  brief,
  system:    parseDesignSystem(accumulated),
  timestamp: Date.now(),
}
turnsRef.current = [...turnsRef.current, turn]
setTurns(turnsRef.current)
setStatus('done')
```

During streaming, the in-flight turn is **not** in `turns[]`. The `ConversationTerminal` tracks the in-flight brief in its own local `streamingBrief` state, cleared when `status === 'done'`.

## `HexApp` state — `src/components/HexApp/index.tsx`

HexApp owns the visual display layer on top of the conversation state.

### `seeds: MultiSeeds`

The three hex values currently shown in the color panels. Updated by:
1. **New AI turn** — `effectiveSystem` changes → seeds sync to the new system's colors
2. **User edits** — `handleSeedChange` applies manual color picker changes
3. **Restore from SavedSystemsPanel** — `handleRestore` sets seeds directly
4. **URL hydration** — `decodeSystemFromUrl` on first mount

### `pinnedTurnId: string | null`

Controls which turn's `DesignSystem` drives the visual panels.

```
null           → effectiveSystem = currentSystem (last turn)
"<turn-id>"    → effectiveSystem = turns.find(t => t.id === pinnedTurnId)?.system
```

When `↺ use this` is clicked on a past turn:
1. `pinnedTurnId` is set to that turn's id
2. Seeds update to that turn's system colors
3. All panels (TypographyPanel, MotionPanel, ExportPanel) render from the pinned system

**Auto-clear on new generation:** When `currentSystem` changes (new turn completes), the seed sync effect clears `pinnedTurnId`:

```ts
useEffect(() => {
  if (currentSystem) {
    setPinnedTurnId(null)       // ← always show latest after new generation
    setSeeds({ ... })
  }
}, [currentSystem])
```

### `effectiveSystem`

Derived value — not stored in state:

```ts
const effectiveSystem = pinnedTurnId
  ? (turns.find(t => t.id === pinnedTurnId)?.system ?? currentSystem)
  : currentSystem
```

All panels, the save handler, and the export panel receive `effectiveSystem`. The user may be viewing an older turn's system while the conversation history continues to grow.

## `ConversationTerminal` local state

The terminal manages its own display state separately from `useConversation`:

```ts
const [brief, setBrief]                   // current input value
const [streamingBrief, setStreamingBrief] // in-flight turn display (before it lands in turns[])
```

`streamingBrief` is set when the user submits, cleared when `status === 'done' | 'error'`. This bridges the gap between "user clicked send" and "turn appeared in turns[]", allowing `StreamingBlock` to show the user's submitted text during the loading/streaming phase.

## `useSavedSystems` — `src/hooks/useSavedSystems.ts`

Persistence via `localStorage`. Stores up to N saved systems, each with:

```ts
interface SavedSystem {
  id:     string
  brief:  string
  seeds:  MultiSeeds
  system: DesignSystem
}
```

`save(brief, seeds, system)` pushes a new entry. `remove(id)` removes by id. `encodeSystemToUrl` / `decodeSystemFromUrl` base64-encode seeds and brief for share URLs — the full system is **not** in the URL to keep share links short.
