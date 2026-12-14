import type { Metadata } from 'next'
import { HexApp } from '@/components/HexApp'

// When a ?s= share URL is visited, decode the seeds and return a dynamic OG image
export async function generateMetadata(
  { searchParams }: { searchParams: Promise<{ s?: string }> }
): Promise<Metadata> {
  const params = await searchParams
  if (params.s) {
    try {
      const decoded = JSON.parse(decodeURIComponent(atob(params.s)))
      const { seeds } = decoded
      if (seeds?.primary && seeds?.secondary && seeds?.neutral) {
        const p = seeds.primary.replace('#', '')
        const s = seeds.secondary.replace('#', '')
        const n = seeds.neutral.replace('#', '')
        const ogUrl = `/api/og?p=${p}&s=${s}&n=${n}`
        return {
          openGraph: { images: [{ url: ogUrl, width: 1200, height: 630, alt: 'hex design system' }] },
          twitter: { images: [ogUrl] },
        }
      }
    } catch { /* fall through to layout defaults */ }
  }
  return {}
}

export default function Home() {
  return <HexApp />
}

