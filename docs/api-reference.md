# API Reference

## POST /api/suggest

Streams a complete `DesignSystem` as a JSON text stream. Powers all AI generation in the app.

### Request

```
POST /api/suggest
Content-Type: application/json
```

```ts
{
  brief:    string               // Required. Max 500 chars (truncated server-side).
  history?: HistoryMessage[]     // Optional. Prior conversation turns.
}

interface HistoryMessage {
  role:    'user' | 'assistant'
  content: string
}
```

### Response

```
200 OK
Content-Type: text/plain; charset=utf-8
Transfer-Encoding: chunked
```

A streaming text response containing a partial-to-complete JSON object conforming to `DesignSystemSchema`. Chunks are raw JSON tokens — the client accumulates them into a full string before `JSON.parse`.

```ts
// Final accumulated value shape (abbreviated):
{
  "strategy":   "...",
  "commentary": "...",
  "primary":    { "hex": "#1e3a5f", "reasoning": "..." },
  "secondary":  { "hex": "#5b4fcf", "reasoning": "..." },
  "neutral":    { "hex": "#374151", "reasoning": "..." },
  "typography": { "displayFont": "Space Grotesk", "bodyFont": "Inter", ... },
  "spacing":    { "baseUnit": 4, "density": "compact" },
  "motion":     { "springPreset": "stiff", "durationScale": "fast", ... },
  "radius":     "subtle"
}
```

### Error responses

| Status | Condition |
|---|---|
| 400 | Invalid JSON body |
| 400 | Missing or non-string `brief` field |
| 400 | Empty `brief` after trimming |
| 500 | OpenAI API error (propagated) |

### Constraints

- `brief` is truncated to 500 characters server-side before being passed to OpenAI.
- `history` is filtered to valid `{ role, content }` objects and sliced to the last 20 messages (`MAX_HISTORY_TURNS * 2 = 10 turns × 2 messages`).
- The response schema is enforced by OpenAI structured output — invalid or off-topic inputs return a DEFAULT FALLBACK system.

---

## GET /api/css

Generates a CSS custom-property stylesheet from three seed hex colors. CDN-friendly — cacheable, no auth required.

### Request

```
GET /api/css?p=1e3a5f&s=5b4fcf&n=374151
```

| Param | Description | Default |
|---|---|---|
| `p` | Primary seed hex (with or without `#`) | `#2563eb` |
| `s` | Secondary seed hex | `#7c3aed` |
| `n` | Neutral seed hex | `#374151` |

### Response

```
200 OK
Content-Type: text/css; charset=utf-8
Cache-Control: s-maxage=3600, stale-while-revalidate
Access-Control-Allow-Origin: *
```

```css
:root {
  --color-primary-50: oklch(97.5% 0.0062 220.3);
  --color-primary-100: oklch(95.0% 0.0124 220.3);
  /* ... 11 stops × 3 scales = 33 variables */
  --color-secondary-50: ...
  --color-neutral-50: ...
}
```

Color values are output as OKLCH `oklch(L% C H)` strings, not hex. This enables CSS-native wide-gamut color on P3 displays while degrading gracefully on sRGB displays.

---

## GET /api/og

Generates an Open Graph image (1200×630) using `@vercel/og` + Satori.

### Request

```
GET /api/og?p=1e3a5f&s=5b4fcf&n=374151
```

Same `p`, `s`, `n` params as `/api/css`.

### Response

```
200 OK
Content-Type: image/png
Cache-Control: public, immutable, no-transform, max-age=31536000
```

A 1200×630 PNG rendering color swatches for the three seeds, the `#hex` wordmark, and the brand description from the share URL (if present).

### Font dependency

The OG route requires the IBM Plex Mono `.woff` file at build time. It is bundled via `outputFileTracingIncludes` in `next.config.ts`:

```ts
outputFileTracingIncludes: {
  '/api/og': ['./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff'],
}
```

**Note:** Satori does not support `.woff2`. The `.woff` variant from `@fontsource` is required. The font buffer must be sliced with `byteOffset + byteLength` to avoid passing a shared ArrayBuffer pool.
