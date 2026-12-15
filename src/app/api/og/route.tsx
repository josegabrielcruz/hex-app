import { ImageResponse } from 'next/og'
import fs from 'fs'
import path from 'path'

export const runtime = 'nodejs'

// Load IBM Plex Mono from @fontsource package (reliable local source)
function loadFontSync(): Buffer | null {
  try {
    return fs.readFileSync(
      path.join(process.cwd(), 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff')
    )
  } catch {
    return null
  }
}

const W = 1200
const H = 630
const STRIP_H = 180
const AMBER = '#d4a017'
const BG = '#0f0f0f'

const ASCII_LINES = [
  '.##..##..######..##..##.',
  '.##..##..##.......####..',
  '.######..####......##...',
  '.##..##..##.......####..',
  '.##..##..######..##..##.',
]

function sanitize(raw: string | null, fallback: string): string {
  if (!raw) return fallback
  const clean = `#${raw.replace(/^#/, '')}`
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const p = sanitize(searchParams.get('p'), '#2563eb')
  const s = sanitize(searchParams.get('s'), '#7c3aed')
  const n = sanitize(searchParams.get('n'), '#374151')

  const fontBuffer = loadFontSync()
  // Buffer.buffer is the full shared pool — must slice to the font's exact byte range
  const fontData = fontBuffer
    ? fontBuffer.buffer.slice(fontBuffer.byteOffset, fontBuffer.byteOffset + fontBuffer.byteLength) as ArrayBuffer
    : null
  const fonts = fontData
    ? [{ name: 'IBM Plex Mono', data: fontData, style: 'normal' as const }]
    : []

  const family = 'IBM Plex Mono'

  return new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          background: BG,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          fontFamily: family,
        }}
      >
        {/* Content area */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: '64px 72px 0',
            gap: 24,
          }}
        >
          {/* ASCII logo */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {ASCII_LINES.map((line, i) => (
              <span
                key={i}
                style={{
                  fontFamily: family,
                  fontSize: 20,
                  lineHeight: 1.25,
                  letterSpacing: 0,
                  color: AMBER,
                  opacity: 0.45,
                  whiteSpace: 'pre',
                }}
              >
                {line}
              </span>
            ))}
          </div>

          {/* Wordmark + tagline */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
            <span
              style={{
                fontFamily: family,
                fontSize: 52,
                fontWeight: 700,
                color: AMBER,
                letterSpacing: '-0.01em',
                lineHeight: 1,
              }}
            >
              #hex
            </span>
            <span
              style={{
                fontFamily: family,
                fontSize: 20,
                color: '#5a5a5a',
                letterSpacing: '0.04em',
              }}
            >
              {'> ai design thinking partner'}
            </span>
          </div>
        </div>

        {/* Color strips */}
        <div style={{ display: 'flex', width: W }}>
          {[
            { color: p, label: p.toUpperCase() },
            { color: s, label: s.toUpperCase() },
            { color: n, label: n.toUpperCase() },
          ].map(({ color, label }, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: STRIP_H,
                background: color,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'flex-end',
                padding: '14px 18px',
              }}
            >
              <span
                style={{
                  fontFamily: family,
                  fontSize: 13,
                  color: 'rgba(255,255,255,0.5)',
                  letterSpacing: '0.06em',
                }}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
    { width: W, height: H, fonts }
  )
}
