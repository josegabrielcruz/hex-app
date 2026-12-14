'use client'

import { useState, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import JSZip from 'jszip'
import { SPRING } from '@/lib/springs'
import { generateSystemCss, downloadFile } from '@/lib/generateSystemCss'
import {
  toCssVarsMulti, toTailwindV3, toTailwindV4Multi,
  toFigmaTokensMulti, toStyleDictionaryMulti,
  EXPORT_FORMATS,
} from '@/lib/export'
import type { UseMultiPaletteResult } from '@/hooks/useMultiPalette'
import type { DesignSystem } from '@/lib/ai/schema'
import type { MultiSeeds } from '@/types'
import styles from './ExportPanel.module.css'

type ExportTab = 'css' | 'tailwind' | 'tailwind-v4' | 'figma' | 'style-dictionary' | 'cdn'

const TABS: Array<{ id: ExportTab; label: string; fileExt: string }> = [
  { id: 'css',              label: 'CSS',           fileExt: 'css'  },
  { id: 'tailwind',         label: 'Tailwind v3',   fileExt: 'js'   },
  { id: 'tailwind-v4',      label: 'Tailwind v4',   fileExt: 'css'  },
  { id: 'figma',            label: 'Figma',         fileExt: 'json' },
  { id: 'style-dictionary', label: 'Style Dict',    fileExt: 'json' },
  { id: 'cdn',              label: 'CDN',           fileExt: 'html' },
]

interface ExportPanelProps {
  seeds: MultiSeeds
  palette: UseMultiPaletteResult
  system: DesignSystem | null
}

export function ExportPanel({ seeds, palette, system }: ExportPanelProps) {
  const [activeTab, setActiveTab] = useState<ExportTab>('css')
  const [copied, setCopied]       = useState(false)
  const prefersReduced = useReducedMotion()

  const scales = [
    palette.primary.lightScale,
    palette.secondary.lightScale,
    palette.neutral.lightScale,
  ]

  // Build output for the active tab
  const output = useCallback((): string => {
    switch (activeTab) {
      case 'css':              return generateSystemCss(palette, system)
      case 'tailwind':         return scales.map(s => toTailwindV3(s)).join('\n\n')
      case 'tailwind-v4':      return toTailwindV4Multi(scales)
      case 'figma':            return toFigmaTokensMulti(scales)
      case 'style-dictionary': return toStyleDictionaryMulti(scales)
      case 'cdn': {
        const p = seeds.primary.replace('#', '')
        const s = seeds.secondary.replace('#', '')
        const n = seeds.neutral.replace('#', '')
        return [
          '<!-- hex CDN — color scale CSS variables -->',
          `<link`,
          `  rel="stylesheet"`,
          `  href="https://your-hex-app.vercel.app/api/css?p=${p}&s=${s}&n=${n}"`,
          `/>`,
        ].join('\n')
      }
    }
  }, [activeTab, palette, system, seeds, scales]) // eslint-disable-line react-hooks/exhaustive-deps

  const fileExt = TABS.find(t => t.id === activeTab)?.fileExt ?? 'txt'
  const mimeType = fileExt === 'json' ? 'application/json'
                 : fileExt === 'js'   ? 'text/javascript'
                 : 'text/plain'

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(output())
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }, [output])

  const handleDownload = useCallback(() => {
    downloadFile(output(), `hex-system.${fileExt}`, mimeType)
  }, [output, fileExt, mimeType])

  const handleDownloadAll = useCallback(async () => {
    const zip = new JSZip()

    zip.file('hex-system.css',              generateSystemCss(palette, system))
    zip.file('hex-colors.tailwind-v3.js',   scales.map(s => toTailwindV3(s)).join('\n\n'))
    zip.file('hex-colors.tailwind-v4.css',  toTailwindV4Multi(scales))
    zip.file('hex-colors.figma-tokens.json', toFigmaTokensMulti(scales))
    zip.file('hex-colors.style-dictionary.json', toStyleDictionaryMulti(scales))
    zip.file('README.md', generateReadme(system))

    const blob = await zip.generateAsync({ type: 'blob' })
    downloadFile(await blob.text(), 'hex-design-system.zip', 'application/zip')

    // Use URL approach for binary blobs
    const url = URL.createObjectURL(blob)
    const a   = document.createElement('a')
    a.href     = url
    a.download = 'hex-design-system.zip'
    a.click()
    URL.revokeObjectURL(url)
  }, [palette, system, scales]) // eslint-disable-line react-hooks/exhaustive-deps

  const code = output()

  return (
    <motion.div
      className={styles.panel}
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING.gentle}
    >
      {/* Section header */}
      <div className={styles.sectionHeader}>
        <span className={styles.sectionAddr}>[0x06]</span>
        <span className={styles.sectionTitle}>export</span>
        <span className={styles.sectionRule} aria-hidden="true" />
        <button className={styles.zipBtn} onClick={handleDownloadAll} title="Download all formats as ZIP">
          ↓ .zip
        </button>
      </div>

      {/* Format tabs */}
      <div className={styles.tabRow} role="tablist" aria-label="Export format">
        {TABS.map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Code block */}
      <div className={styles.codeWrapper}>
        <pre className={styles.code} tabIndex={0} aria-label={`${activeTab} export`}>
          <code>{code}</code>
        </pre>
      </div>

      {/* Action bar */}
      <div className={styles.actions}>
        <button className={styles.copyBtn} onClick={handleCopy} aria-label="Copy to clipboard">
          {copied ? '✓ copied' : 'copy'}
        </button>
        <button className={styles.downloadBtn} onClick={handleDownload} aria-label="Download file">
          download .{fileExt}
        </button>
      </div>
    </motion.div>
  )
}

function generateReadme(system: DesignSystem | null): string {
  const lines = [
    '# hex Design System',
    '',
    '> Generated by hex — AI Design System Studio',
    '',
    '## Files',
    '',
    '| File | Description |',
    '|---|---|',
    '| `hex-system.css` | Full system — colors, typography, spacing, motion, radius |',
    '| `hex-colors.tailwind-v3.js` | Color tokens for Tailwind CSS v3 `theme.extend.colors` |',
    '| `hex-colors.tailwind-v4.css` | Color tokens for Tailwind CSS v4 `@theme {}` block |',
    '| `hex-colors.figma-tokens.json` | Color tokens for Figma Token Studio |',
    '| `hex-colors.style-dictionary.json` | Color tokens for Style Dictionary |',
    '',
    '## Usage',
    '',
    '### CSS',
    '```html',
    '<link rel="stylesheet" href="hex-system.css" />',
    '```',
    '',
    '```css',
    '.button-primary {',
    '  background-color: var(--color-primary-600);',
    '  color: var(--color-primary-50);',
    '  border-radius: var(--radius);',
    '  font-family: var(--font-body);',
    '}',
    '```',
  ]

  if (system) {
    lines.push('', '## System Details', '')
    lines.push(`- **Typography:** ${system.typography.displayFont} (display), ${system.typography.bodyFont} (body)`)
    lines.push(`- **Type scale:** ${system.typography.scaleRatio}`)
    lines.push(`- **Spacing:** ${system.spacing.baseUnit}px base, ${system.spacing.density}`)
    lines.push(`- **Motion:** ${system.motion.springPreset} spring, ${system.motion.durationScale} durations`)
    lines.push(`- **Radius:** ${system.radius}`)
  }

  return lines.join('\n')
}
