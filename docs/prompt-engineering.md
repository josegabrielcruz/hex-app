# Prompt Engineering

## Structure

The system prompt (`src/lib/ai/prompt.ts`) is a single template literal constant. It has six sections:

```
STRICT RULES          — hard constraints, always enforced
ALLOWED VALUES        — enum tables with guidance for each option
DESIGN SYSTEM PRINCIPLES — color/typography/motion design intent
CALIBRATION EXAMPLES  — 3 few-shot examples (brief → full system)
DEFAULT FALLBACK      — verbatim response for off-topic or non-design inputs
CONVERSATION RULES    — multi-turn refinement behavior
```

## STRICT RULES

```
1. Output JSON ONLY.
2. All enum values must be chosen EXACTLY from the allowed options.
3. Hex colors must be valid 6-digit lowercase hex.
4. Font names must come EXACTLY from the allowed font lists.
5. The "reasoning" fields are short (max 15 words).
6. The "commentary" field MUST always be present.
7. Design questions → answer + generate a demonstrating system.
8. Completely off-topic inputs → return DEFAULT FALLBACK.
```

Rules 7 and 8 are the intent discrimination layer. The model uses context to distinguish "what colors feel retro?" (design question → answer + retro palette) from "what's the weather?" (off-topic → fallback).

## ALLOWED VALUES

Each enum is documented with guidance, not just a list. For example, `motion.springPreset`:

```
"default"  → modals, drawers — natural and responsive (ζ ≈ 1.0)
"gentle"   → large panels, calm brands (ζ ≈ 1.3)
"wobbly"   → playful pops, fun consumer apps (ζ ≈ 0.45)
"stiff"    → enterprise, fintech, precise tools (ζ ≈ 1.1)
"slow"     → luxury, deliberate, full-page transitions (ζ ≈ 2.8)
"bouncy"   → maximum energy, kids apps, games (ζ ≈ 0.32)
```

The ζ (damping ratio) values are from the same spring physics formula used in `src/lib/springs.ts` (ζ = d / (2√(k·m))). The prompt and the code use consistent language so the model's reasoning maps directly to the front-end's physics.

Font lists are exhaustive and curated for quality and variety. `displayFont` has 14 options; `bodyFont` has 12; `monoFont` has 6. All font names are exact strings that match Google Fonts IDs (enabling live loading in `TypographyPanel`).

## CALIBRATION EXAMPLES (few-shot)

Three complete `DesignSystem` examples provide in-context learning:

| Brief | Primary | Secondary | Neutral | Spring | Scale ratio |
|---|---|---|---|---|---|
| Modern fintech | `#1e3a5f` navy | `#5b4fcf` violet | `#374151` steel | stiff | major-third |
| Mindfulness app | `#4a7c59` sage | `#8b7ec8` lavender | `#8a7f74` sand | slow | perfect-fourth |
| Social music | `#e85d35` coral | `#00bcd4` cyan | `#6b5c52` warm brown | wobbly | major-third |

Each example includes `commentary` — this teaches the model the expected register and depth for first-turn responses.

## DEFAULT FALLBACK

A complete, hardcoded `DesignSystem` returned verbatim when input is off-topic:

```json
{
  "strategy": "Modern professional product",
  "commentary": "that doesn't look like a brand description — try something like 'a bold fintech app for Gen Z'...",
  "primary": { "hex": "#2563eb", ... },
  ...
}
```

The fallback is also defined in `src/lib/ai/parseResponse.ts` as a TypeScript constant used when `JSON.parse` fails. The two must stay in sync — if the AI returns the fallback and it's then parsed by `parseDesignSystem`, the result should be identical to the hardcoded TS fallback.

## CONVERSATION RULES

Applied to all multi-turn interactions:

```
1. Return a COMPLETE updated DesignSystem — not a diff.
2. Populate "commentary" with 1-2 sentences explaining decisions.
3. Reference the trajectory.
4. If a question (not a refinement) → answer briefly in commentary, return system unchanged.
5. EXCEPTION to rule 4 — "explain the design decisions" → 4-6 sentence educational breakdown.
6. Refinements build on the original direction unless user asks to restart.
7. Write commentary like a collaborator, not a system log.
```

**Rule 1 is critical:** Every response replaces the entire system. The model never returns partial updates or diffs. This simplifies the client — there's no merge logic, no patch application. The latest `turns[]` entry is always the complete, current truth.

**Rule 5 triggers the explain chip.** The front-end sends `"explain the design decisions you made — what does each choice say about the brand..."` — this exact phrasing triggers rule 5's structured breakdown rather than rule 4's brief answer. Rule 5 instructs: *"one sentence on color (why these hues), one on typography (why this pairing), one on motion (what the spring preset means in practice), one on spacing/radius."*

## Decisions and tradeoffs

**gpt-4o-mini over gpt-4o:** At the time of writing, gpt-4o-mini supports structured output with comparable quality for design system generation at ~10× lower cost per request. The structured schema constraint compensates for any capability gap.

**`streamObject` over `generateObject`:** Streaming allows the progressive swatch preview — the first hex values arrive in ~15% of the stream, letting the UI feel responsive before the full system is complete. `generateObject` would require the full response before anything renders.

**Commentary as assistant history, not full JSON:** Sending full JSON as the assistant's turn would be ~1,500 tokens per prior turn. Commentary is 50-150 tokens and contains enough semantic signal (what changed, why) for the model to continue coherent refinement.

**Static system prompt:** The system prompt is never modified at runtime based on user input. User briefs go into `messages[user].content` only. This eliminates an entire class of prompt injection — there's no string interpolation that could move user content into instruction position.
