import type { Metadata } from 'next'
import { IBM_Plex_Mono } from 'next/font/google'
import './globals.css'

const ibmPlexMono = IBM_Plex_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000'
  ),
  title: 'hex — AI design thinking partner',
  description: 'Describe a brand direction. hex surfaces a design system to react to — colors, typography, spacing, and motion — then refines it through conversation.',
  keywords: ['design system', 'AI', 'design tokens', 'color palette', 'typography', 'brand design'],
  openGraph: {
    title: 'hex — AI design thinking partner',
    description: 'Describe a brand direction. hex surfaces a design system to react to.',
    type: 'website',
    images: [{ url: '/api/og', width: 1200, height: 630, alt: 'hex — AI design thinking partner' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'hex — AI design thinking partner',
    description: 'Describe a brand direction. hex surfaces a design system to react to.',
    images: ['/api/og'],
  },
  icons: {
    icon: [
      {
        url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🔮</text></svg>',
        type: 'image/svg+xml',
      },
    ],
  },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // Anti-FOSC: inline script sets data-theme before first paint
    <html lang="en" className={ibmPlexMono.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('hex-theme');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light')}catch(e){}})()`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
