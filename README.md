# hex

**AI design thinking partner.** Describe a brand direction or ask a design question — hex generates a complete design system to react to, then refines it through conversation.

**[Live demo →](https://hex.josecruz.dev)**

---

## What it does

Type a brief like *"a bold fintech app for Gen Z"* and hex produces:

- **OKLCH color scales** — 11-stop perceptually-uniform scales for primary, secondary, and neutral, with WCAG AA/AAA contrast scoring
- **Typography pairing** — display + body + mono font recommendation, loaded live from Google Fonts, with a full type scale specimen
- **Motion personality** — a named spring preset (from `default` to `bouncy`) with a live physics demo you can replay
- **Spacing + radius** — base unit, density, and shape language tokens
- **Component preview** — a live mock UI that actually applies the generated fonts, radius, and spring preset so you can feel the system, not just read it

Each response is a complete, renderable design system — not a diff. Refine through conversation until it's right, then export to CSS custom properties, Tailwind v3/v4, Figma tokens, or Style Dictionary.

---

## Technical highlights

- **Conversational AI loop** — full message history sent with each request (sliding window of 10 turns). The AI returns a complete `DesignSystem` on every turn, explained in its own `commentary` field.
- **Streaming with partial seeds** — color hex values are extracted mid-stream so swatches appear progressively while the full JSON is still generating.
- **OKLCH color engine** — built on [culori](https://culorijs.org/). All 11 stops are computed in OKLCH space to maintain perceptual uniformity across chroma.
- **Design question support** — the AI distinguishes brand briefs from design theory questions (`"what colors feel retro?"`) and responds to both: a question gets an answer *plus* a system that demonstrates the answer.
- **Turn restore** — conversation history is preserved per session; any past turn's system can be restored to the panels without losing conversation context.
- **Floating prompt** — a compact input bar slides up from the bottom when the terminal scrolls out of view, so refinements are always one keystroke away.

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack) |
| AI | AI SDK v7 · `streamObject` · gpt-4o-mini |
| Color math | culori (OKLCH) |
| Animation | Framer Motion |
| Styling | CSS Modules + custom properties |
| Deployment | Vercel |

---

## Running locally

```bash
git clone https://github.com/josegabrielcruz/hex
cd hex
npm install
```

Create `.env.local`:

```
OPENAI_API_KEY=sk-...
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Export formats

| Format | Use case |
|---|---|
| CSS custom properties | Drop into any project |
| Tailwind v3 | `extend` block for `colors`, `fontFamily`, `borderRadius` |
| Tailwind v4 | `@theme` block |
| Figma tokens | Paste into Figma Token Studio |
| Style Dictionary | Multi-platform token pipeline |
| CDN `<link>` | Font imports for the suggested typefaces |
