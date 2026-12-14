import { generateScale } from '@/lib/palette'
import { generateDarkScale } from '@/lib/darkScale'

const FALLBACK = { p: '#2563eb', s: '#7c3aed', n: '#374151' }

function sanitize(raw: string | null, fallback: string): string {
  if (!raw) return fallback
  const clean = `#${raw.replace(/^#/, '')}`.trim()
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback
}

function cssVarName(name: string, step: number): string {
  return `--color-${name}-${step}`
}

export async function GET(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url)
  const primary   = sanitize(searchParams.get('p'), FALLBACK.p)
  const secondary = sanitize(searchParams.get('s'), FALLBACK.s)
  const neutral   = sanitize(searchParams.get('n'), FALLBACK.n)

  const scales = [
    { name: 'primary',   seed: primary   },
    { name: 'secondary', seed: secondary },
    { name: 'neutral',   seed: neutral   },
  ]

  const lines: string[] = [':root {']
  for (const { name, seed } of scales) {
    const scale = generateScale(seed, name)
    for (const stop of scale.stops) {
      lines.push(`  ${cssVarName(name, stop.step)}: ${stop.cssOklch};`)
    }
  }
  lines.push('}')

  const css = lines.join('\n')

  return new Response(css, {
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Cache-Control': 's-maxage=3600, stale-while-revalidate',
      'Access-Control-Allow-Origin': '*',
    },
  })
}
