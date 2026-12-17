# AI Pipeline

## Overview

The AI pipeline turns a user's natural language brief into a structured `DesignSystem` object, streamed token-by-token from OpenAI and assembled incrementally on the client.

```
User types brief
      │
      ▼
useConversation.send(brief)
      │  builds messages[] from turnsRef (history)
      ▼
POST /api/suggest  { brief, history[] }
      │
      ▼
route.ts
  ├── validates body
  ├── slices history to last MAX_HISTORY_TURNS * 2 messages
  └── streamObject(gpt-4o-mini, DesignSystemSchema, messages[])
                  │
                  │  OpenAI streams JSON tokens
                  ▼
      result.toTextStreamResponse()
                  │
                  │  ReadableStream → fetch response
                  ▼
useConversation (client)
  ├── reader.read() loop
  ├── accumulated += chunk
  ├── extractPartialSeeds(accumulated) → setPartialSeeds (live swatches)
  └── [on done] parseDesignSystem(accumulated) → new ConversationTurn
```

## Structured output

The AI SDK's `streamObject` sends the `DesignSystemSchema` to OpenAI as a JSON Schema, enabling OpenAI's **structured output** mode. This means:

- The model is **constrained to only emit valid JSON** matching the schema — it cannot produce free text, markdown, or prose outside the JSON envelope.
- Every field in `properties` must appear in `required` (OpenAI's requirement). All fields in `DesignSystemSchema` are required; using `.optional()` causes a `AI_APICallError`.
- The `commentary` and `strategy` fields are `z.string()` — these are the only fields where the model has free expression. All other fields are enums, numbers, or regex-validated strings.

```ts
// src/lib/ai/schema.ts (abbreviated)
export const DesignSystemSchema = z.object({
  strategy:   z.string().max(400),
  commentary: z.string().max(1000),
  primary:    ColorSuggestion,          // { hex, reasoning }
  secondary:  ColorSuggestion,
  neutral:    ColorSuggestion,
  typography: z.object({ displayFont, bodyFont, monoFont, scaleRatio, reasoning }),
  spacing:    z.object({ baseUnit: z.union([z.literal(4), z.literal(8)]), density }),
  motion:     z.object({ springPreset, durationScale, reasoning }),
  radius:     z.enum(['none', 'subtle', 'standard', 'rounded', 'pill']),
})
```

The schema serves double duty: type safety in TypeScript and content control at the model boundary.

## Streaming assembly

OpenAI streams the JSON object token by token. The client accumulates the raw byte stream into a string and applies two passes:

**Pass 1 — mid-stream, regex-based** (`extractPartialSeeds`):
```ts
const matches = [...text.matchAll(/"hex"\s*:\s*"(#[0-9a-f]{6})"/gi)]
if (matches[0]) seeds.primary   = matches[0][1]
if (matches[1]) seeds.secondary = matches[1][1]
if (matches[2]) seeds.neutral   = matches[2][1]
```
The first three `"hex"` values in document order correspond to primary, secondary, and neutral. This extracts color seeds before the JSON is complete, powering the progressive swatch preview during streaming.

**Pass 2 — on completion, JSON.parse-based** (`parseDesignSystem`):
```ts
const parsed = JSON.parse(raw) as DesignSystem
// sanity check on required fields, return FALLBACK on failure
```
This produces the final `DesignSystem` object added to `turns[]`.

## Conversation history

Each `ConversationTurn` stores its `brief` and `system`. When the user sends a follow-up, `buildHistory` serializes prior turns into the `messages[]` format:

```ts
function buildHistory(turns: ConversationTurn[]) {
  return turns.flatMap(turn => [
    { role: 'user',      content: turn.brief },
    { role: 'assistant', content: turn.system.commentary },
  ])
}
```

**Why `commentary` as assistant content, not full JSON?**
Sending the full `DesignSystem` JSON as the assistant's content would be ~1,500 tokens per turn. The `commentary` field is 50–150 tokens and captures the AI's reasoning trajectory — enough context for coherent refinement without runaway cost.

The API route enforces `MAX_HISTORY_TURNS = 10`:
```ts
.slice(-MAX_HISTORY_TURNS * 2)  // keep last N user+assistant pairs
```

## The `commentary` field

`commentary` is a 1,000-character string the AI uses as a natural language channel alongside the structured JSON. It serves three purposes:

1. **Standard turns** — 1-2 sentences explaining the design direction: *"bold navy anchors authority, the stiff spring keeps interactions precise."*
2. **Explain requests** — when the user asks `"explain the design decisions"`, CONVERSATION RULES rule 5 triggers a 4-6 sentence educational breakdown covering color, typography, motion, and spacing.
3. **Off-topic redirect** — the DEFAULT FALLBACK `commentary` tells the user the input wasn't a valid brand direction and shows example queries.

The `commentary` text is what the terminal thread displays under each turn's seed rows. The `strategy` field (a tighter, more structured summary) is not shown in the UI directly — it was superseded by `commentary` in Phase 11.

## Security

### Structured output as a content guardrail

The primary defense against prompt injection and unexpected output is the **JSON schema constraint**. Because OpenAI's structured output mode forces every response to conform to `DesignSystemSchema`, any malicious content embedded in a user brief can only affect the free-text fields (`strategy`, `commentary`, `reasoning` subfields). It cannot:

- Cause the model to return executable code
- Escape the JSON envelope
- Override enum fields with arbitrary values
- Produce a response that bypasses `parseDesignSystem`'s sanity checks

### API key protection

`OPENAI_API_KEY` is a server-side environment variable only. It is never referenced in `'use client'` files and never bundled into the browser. All OpenAI calls happen in `app/api/suggest/route.ts` on the server.

### Input sanitization

```ts
const brief = body.brief.trim().slice(0, MAX_BRIEF_LENGTH)  // MAX_BRIEF_LENGTH = 500
```

The brief is truncated to 500 characters server-side before being passed to the model. The raw body is validated with explicit type checks before use — no raw `req.body` access.

### No system prompt injection

The user's brief is placed in `messages[user].content`, **not** interpolated into the system prompt string. The system prompt is a static constant (`SYSTEM_PROMPT`) that never includes user input. This prevents classic prompt injection via brief content.

### Design question vs. off-topic discrimination

There is no client-side input regex guard (it was removed in Phase 11 to allow design questions). Intent discrimination is delegated to the model via CONVERSATION RULES:

- Design questions (`"what colors feel retro?"`) → AI answers + generates a matching system
- Genuinely off-topic (`"what's the weather?"`) → AI returns DEFAULT FALLBACK with a redirect message

The DEFAULT FALLBACK's `commentary` explains the input wasn't recognized as a design question, guiding the user without exposing implementation details.

### Rate limiting

There is no application-level rate limiting implemented. Vercel's default function concurrency limits and OpenAI's account-level rate limits provide the primary guardrails. For a production deployment with public access, adding a rate-limit middleware (e.g., `@upstash/ratelimit`) at the route level would be the next step.
