# hex — Roadmap

> AI design thinking partner. Describe your brand direction, refine through conversation — hex surfaces color scales, typography, spacing, motion personality, and live component previews as a starting point for your design system.

> **Positioning:** hex is a collaborator, not a generator. It doesn't replace design judgment — it accelerates exploration. The goal is to give designers something real to react to in seconds, then iterate toward a direction together.

**Stack:** Next.js · TypeScript · TanStack Query + Router · Framer Motion · Rive · culori (OKLCH)  
**Relationship to paleta:** ~60% of the hard work (color engine, AI pipeline, export formats) ports directly from paleta. hex builds the product layer on top.

---

## Phase 0 — Foundation
*Get the project skeleton right before writing a single feature.*

- [ ] `npx create-next-app@latest hex --typescript --tailwind --app` (or plain CSS modules to match paleta conventions)
- [ ] Install TanStack Router (`@tanstack/react-router`) + TanStack Query (`@tanstack/react-query`)
- [ ] Install Framer Motion, culori, Zod, AI SDK (`ai`, `@ai-sdk/openai`)
- [ ] Set up `src/styles/tokens.css` with full token set (colors, typography, spacing, motion)
- [ ] Copy `src/lib/springs.ts` from settle — canonical spring presets
- [ ] Route structure: `/` (brief) → `/system` (generated result) → `/export`
- [ ] Vercel project + `OPENAI_API_KEY` env var
- [ ] Basic light/dark theme (`useTheme` hook from paleta, adapted)

**Deliverable:** Empty app that routes, themes, and builds cleanly.

---

## Phase 1 — Color Engine Port
*The hardest algorithmic work is already done. Transplant it.*

- [ ] Copy from paleta → `src/lib/palette.ts`, `darkScale.ts`, `harmony.ts`
- [ ] Copy from paleta → `src/lib/contrast.ts`, `semanticPairs.ts`
- [ ] Copy from paleta → `src/lib/tokens.ts`, `src/lib/shuffle.ts`
- [ ] Copy from paleta → `src/hooks/usePalette.ts`, `useMultiPalette.ts`
- [ ] Smoke test: generate a 3-scale OKLCH system from hardcoded seeds and render hex values to the page
- [ ] Copy from paleta → `src/lib/export.ts` (CSS vars, Tailwind v3/v4, Figma, Style Dictionary)

**Deliverable:** Color math working end-to-end. No UI yet.

---

## Phase 2 — AI Pipeline
*Extend paleta's proven streaming pattern to cover the full design system schema.*

- [ ] Copy from paleta → `api/suggest` route handler pattern, adapt to Next.js `app/api/suggest/route.ts`
- [ ] Extend `PaletteSchema` (Zod) to cover the full system:
  ```ts
  // new fields added to the existing color schema:
  typography: { displayFont, bodyFont, monoFont, scaleRatio }
  spacing:    { baseUnit, scale: 'minor-third' | 'major-third' | 'golden' }
  motion:     { springPreset: 'default' | 'gentle' | 'wobbly' | 'stiff' | 'slow' | 'bouncy', durationScale: 'fast' | 'base' | 'slow' }
  radius:     { sm, base, lg }
  ```
- [ ] Rewrite system prompt for brand brief → full design system output (not just color seeds)
- [ ] `useSystemGenerate` hook — streams generation, tracks per-field arrival, exposes `status` and `partialSystem`
- [ ] Prompt injection hardening (port `looksOffTopic()` guard from paleta's BrandInput)

**Deliverable:** POST a brand brief, receive a streaming `DesignSystem` object. No UI yet.

---

## Phase 3 — Brief Input UI
*The incantation. The whole product hinges on this feeling right.*

- [ ] `BriefInput` component — multi-field form:
  - Brand name + one-line description (required)
  - Industry (dropdown with freeform)
  - 3 adjectives (chip input)
  - Competitor/inspiration brands (optional)
  - Tone: Playful ↔ Serious slider
- [ ] Real-time generation preview — fields populate as the stream arrives
- [ ] Animated loading state — Framer Motion stagger, `SPRING.default`
- [ ] Error + retry state
- [ ] "Try an example" buttons for cold-start

**Deliverable:** User types a brief, hits Generate, watches the system materialize.

---

## Phase 4 — Color System View
*The first thing they see after generation. Must be beautiful.*

- [ ] `PaletteDisplay` — 3-scale grid (primary, secondary, neutral) adapted from paleta's `PaletteScale`
- [ ] Seed color pickers — override any AI-suggested seed and regenerate the scale instantly
- [ ] WCAG contrast matrix (port `ContrastMatrix` from paleta)
- [ ] Semantic token grid (port `SemanticTokenGrid` from paleta)
- [ ] Light/dark mode toggle — both scales visible simultaneously
- [ ] P3 Display mode indicator (port from paleta)

**Deliverable:** Full color system preview, editable, WCAG-validated.

---

## Phase 5 — Typography + Spacing
*Text and rhythm. The parts most design system tools skip.*

- [ ] `TypographyPreview` component:
  - Display, body, mono font recommendations (Google Fonts via `@next/font` or manual `@font-face`)
  - Live type scale (xs → 9xl) using the AI-suggested scale ratio
  - Editable font overrides
- [ ] `SpacingScale` component — visual ruler showing all spacing tokens (4px base → 320px)
- [ ] `BorderRadiusPreview` — swatch grid showing sm/base/lg/full applied to shapes
- [ ] All values emitted as CSS custom properties

**Deliverable:** Typography and spacing preview sections with editable overrides.

---

## Phase 6 — Motion Personality
*The differentiator. Where hex earns its Rive integration.*

- [ ] `MotionPersonalityCard` — displays the AI-inferred spring preset with:
  - Preset name + ζ damping ratio
  - Live CSS preview: a card, button, and modal entrance using the recommended spring
  - "Open in Settle" link with pre-filled stiffness/damping/mass values
- [ ] Duration scale visualization — 5 stops (instant → lazy) with live CSS transition examples
- [ ] Bezier easing swatches — `--ease-out-expo`, `--ease-out-back`, `--ease-anticipate`
- [ ] **Rive integration (stretch):** pre-built `.riv` files for each spring personality (bouncy/stiff/gentle/etc.) that play the character visually when selected
- [ ] All motion values emitted as CSS custom properties

**Deliverable:** Motion personality section with live previews and Settle integration.

---

## Phase 7 — Component Library Preview
*Proof that the system works together. The "so what" moment.*

- [ ] `ComponentPreview` — renders assembled UI components styled entirely with generated CSS tokens:
  - Primary button (default + hover + active states)
  - Card with surface/border/text tokens
  - Text input with focus ring
  - Badge / chip
  - Skeleton loader (uses motion tokens)
- [ ] Live theming — preview components update instantly when any token is edited
- [ ] Light + dark mode toggle for the preview

**Deliverable:** A mini design system in action, not just a table of tokens.

---

## Phase 8 — Export
*The payoff. Everything generated should be downloadable in every format.*

- [ ] Export panel (port and extend `ExportPanel` from paleta):
  - CSS custom properties
  - Tailwind v3 (`theme.extend`)
  - Tailwind v4 (`@theme {}`)
  - Figma tokens JSON
  - Style Dictionary JSON
- [ ] **ZIP bundle** — all formats + a generated `README.md` explaining the system, as a single download
- [ ] CDN link (port `api/css.ts` from paleta, extend for all tokens)
- [ ] Copy-to-clipboard for each format

**Deliverable:** One-click export of the complete generated system in any format.

---

## Phase 9 — Persistence
*Save work, return to it, share it.*

- [ ] `useSavedSystems` hook — localStorage for MVP (max 10 systems, deduped by brief hash)
- [ ] System history panel — thumbnail preview of saved systems, click to restore
- [ ] Shareable URL — encode the system as a URL param (compressed JSON) for sharing without auth
- [ ] (Stretch) Vercel KV or Upstash Redis — store systems server-side with a short ID, enable `/s/[id]` share links

**Deliverable:** Users can save, load, and share generated design systems.

---

## Phase 10 — Polish + Launch Prep
*Everything a real product needs.*

- [ ] OG image endpoint (`api/og`) — adapt from paleta, show 3 color strips + system name
- [ ] SEO metadata — `generateMetadata` per route
- [ ] `prefers-reduced-motion` audit across all animated components
- [ ] Performance audit — Lighthouse ≥ 90 on all metrics
- [ ] Mobile responsiveness — Brief input + color preview at 375px
- [ ] 404 page
- [ ] Landing page — hero with live generation demo, features, examples
- [ ] Domain setup (`hex.dev` / `usehex.app` / `hextool.dev`)
- [ ] Vercel deploy with production env vars

**Deliverable:** Publicly accessible product at a real URL.

---

## Phase 11 — Conversational Refinement Loop
*From single-shot generator to AI collaborator. The upgrade that separates hex from every other portfolio AI tool.*

- [ ] Migrate `api/suggest/route.ts` to accept `messages: { role, content }[]` conversation history alongside the brief
- [ ] Update `streamObject` call to pass full message history — each turn returns a complete `DesignSystem` that replaces the current one
- [ ] Extend system prompt: AI should explain what changed and why in natural language, ask clarifying questions, and reference prior turns
- [ ] `useConversation` hook — manages message history array, exposes `addMessage`, `clearHistory`; replaces the current `useSystemGenerate` brief/reset pattern
- [ ] Refactor `BriefInput` into a scrollable terminal thread showing the full exchange:
  ```
  > a bold fintech app for Gen Z
  ↯ generating…
    primary  #2563eb  spring  wobbly
    bold electric blue + wobbly spring — energetic but not reckless.

  > make it feel more trustworthy
  ↯ generating…
    primary  #1e3a8a  spring  default
    steadied the blue, calmed the spring. confidence without edge.
  ```
- [ ] After each AI response, render 2–3 AI-suggested follow-up chips spanning all system axes:
  - **Color** — "make it warmer", "try a monochromatic palette", "increase contrast"
  - **Typography** — "make it more editorial", "try something humanist", "tighter scale"
  - **Motion** — "make it snappier", "more playful", "slow and deliberate"
  - **Tone (holistic)** — "more trustworthy", "more energetic", "more minimal" — the AI reasons across all axes simultaneously, not just color
- [ ] Token budget management — sliding context window once history grows
- [ ] Off-topic guard stays; add refinement-intent check so AI knows when to adjust vs. start fresh

**Deliverable:** A live conversation with an AI design collaborator. Each reply updates the full system in real time.

---

## Phase 12 — Reframing
*Align all copy with the thinking-partner positioning. No code changes — just language.*

- [ ] Update tagline in `BriefInput`: `hex::stdin` and hint text to reflect exploration over generation
  - Current: "describe your brand. hex conjures the full system."
  - Target: something like "describe a direction. hex gives you a system to react to."
- [ ] Update the `> ai design system studio` tagline under the logo — shift from "studio" (output-focused) to partner/exploration language
- [ ] Review ExportPanel copy: "export your design system" → "export this direction"
- [ ] Review SavedSystemsPanel: "save" → consider "save this direction" or keep "save" (terse is fine)
- [ ] Landing page copy (Phase 10) — write hero headline and subtext using thinking-partner framing from the start, not retrofitted after
- [ ] README and any public-facing docs — update product description

**Deliverable:** Every user-facing string reflects the same product philosophy: hex accelerates exploration, the designer decides.

---

## Stretch Goals (Post-Launch)

- **Rive motion previews** — custom `.riv` files for each spring personality
- **Font pairing intelligence** — score pairing compatibility, suggest alternatives
- **AI iteration** — ~~promoted to Phase 11~~
- **Team collaboration** — share systems, leave comments, fork variants
- **Figma plugin** — push generated tokens directly into a Figma file
- **VSCode extension** — inject generated CSS tokens into the current project

---

## Effort Snapshot

| Phase | Effort | Paleta source |
|---|---|---|
| 0 — Foundation | Low | Setup only |
| 1 — Color Engine | Very Low | Direct port |
| 2 — AI Pipeline | Low | Port + schema extension |
| 3 — Brief Input | Medium | Net new |
| 4 — Color View | Low | Port + minor adaptation |
| 5 — Typography + Spacing | Medium | Net new |
| 6 — Motion Personality | Medium–High | Net new + Rive |
| 7 — Component Preview | Medium | Net new |
| 8 — Export | Low | Port + ZIP bundler |
| 9 — Persistence | Low | Port usePaletteHistory pattern |
| 10 — Launch Prep | Medium | Mostly new (landing page) |
| 11 — Conversational Loop | Medium | Backend: low · Frontend: high |
| 12 — Reframing (copy) | Low | Copy-only, no code |
