'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import { useTheme } from '@/hooks/useTheme'
import { useMultiPalette } from '@/hooks/useMultiPalette'
import { useSystemGenerate } from '@/hooks/useSystemGenerate'
import { useSavedSystems, decodeSystemFromUrl } from '@/hooks/useSavedSystems'
import { BriefInput } from '@/components/BriefInput'
import { SavedSystemsPanel } from '@/components/SavedSystemsPanel'
import { ColorSystemPanel } from '@/components/ColorSystemPanel'
import { TypographyPanel } from '@/components/TypographyPanel'
import { MotionPanel } from '@/components/MotionPanel'
import { ComponentPreview } from '@/components/ComponentPreview'
import { ExportPanel } from '@/components/ExportPanel'
import styles from './HexApp.module.css'
import type { MultiSeeds } from '@/types'
import type { SavedSystem } from '@/hooks/useSavedSystems'

const DEFAULT_SEEDS: MultiSeeds = { primary: '#2563eb', secondary: '#7c3aed', neutral: '#374151' }

// Dot-matrix bitmap font — # as lit pixels, . as the grid
const HEX_ASCII = `.##..##..######..##..##.
.##..##..##.......####..
.######..####......##...
.##..##..##.......####..
.##..##..######..##..##.
........................`

function AsciiLogo({ className }: { className?: string }) {
  const [mounted, setMounted] = useState(false)
  // Delays live in a ref — computed client-only to avoid SSR hydration mismatch
  const delays = useRef<number[]>([])

  useEffect(() => {
    delays.current = HEX_ASCII.split('').map(c =>
      c === '#' ? Math.floor(Math.random() * 580) : 0
    )
    setMounted(true)
  }, [])

  return (
    <pre aria-hidden="true" className={className}>
      {HEX_ASCII.split('').map((char, i) =>
        char === '#' ? (
          <span
            key={i}
            className={mounted ? styles.asciiChar : undefined}
            style={mounted ? { animationDelay: `${delays.current[i]}ms` } : { opacity: 0 }}
          >
            {char}
          </span>
        ) : char
      )}
    </pre>
  )
}

export function HexApp() {
  const { theme, toggle } = useTheme()
  const { status, system, partialSeeds, error, generate, reset } = useSystemGenerate()
  const [seeds, setSeeds] = useState<MultiSeeds>(DEFAULT_SEEDS)
  const [brief, setBrief]   = useState('')
  const { saved, save, remove } = useSavedSystems()

  // Hydrate from ?s= share URL on first mount
  useEffect(() => {
    const decoded = decodeSystemFromUrl()
    if (!decoded) return
    setBrief(decoded.brief)
    setSeeds(decoded.seeds)
    // Clear the param so refreshing doesn't re-hydrate over user edits
    const url = new URL(window.location.href)
    url.searchParams.delete('s')
    window.history.replaceState(null, '', url.toString())
  }, [])

  // Update seeds when a new system is generated
  useEffect(() => {
    if (system) {
      setSeeds({
        primary:   system.primary.hex,
        secondary: system.secondary.hex,
        neutral:   system.neutral.hex,
      })
    }
  }, [system])

  const handleGenerate = useCallback((text: string) => {
    setBrief(text)
    generate(text)
  }, [generate])

  const handleSeedChange = useCallback((name: keyof MultiSeeds, hex: string) => {
    setSeeds(prev => ({ ...prev, [name]: hex }))
  }, [])

  const handleSave = useCallback(() => {
    if (system && brief) save(brief, seeds, system)
  }, [system, brief, seeds, save])

  const handleRestore = useCallback((entry: SavedSystem) => {
    setBrief(entry.brief)
    setSeeds(entry.seeds)
  }, [])

  const palette = useMultiPalette(seeds)
  const prefersReduced = useReducedMotion()

  // Reveal wordmark + header border once briefSection scrolls out of view
  const briefRef = useRef<HTMLDivElement>(null)
  const [briefInView, setBriefInView] = useState(true)
  useEffect(() => {
    const el = briefRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setBriefInView(entry.isIntersecting),
      { threshold: 0 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={styles.root}>
      <header className={`${styles.header} ${!briefInView ? styles.headerScrolled : ''}`}>
        <span className={`${styles.wordmark} ${!briefInView ? styles.wordmarkVisible : ''}`}>#hex</span>
        <div className={styles.headerActions}>
          {system && brief && (
            <button className={styles.saveBtn} onClick={handleSave} aria-label="Save system">
              save
            </button>
          )}
          <button className={styles.themeToggle} onClick={toggle} aria-label="Toggle theme">
            {theme === 'dark' ? '◐' : '○'}
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.briefSection} ref={briefRef}>
          <AsciiLogo className={styles.asciiLogo} />
          <p aria-hidden="true" className={styles.tagline}>&gt; ai design system studio</p>

          <SavedSystemsPanel
            saved={saved}
            onRestore={handleRestore}
            onDelete={remove}
          />

          <BriefInput
            status={status}
            partialSeeds={partialSeeds}
            strategy={system?.strategy ?? ''}
            error={error}
            onGenerate={handleGenerate}
            onReset={() => { reset(); setBrief(''); setSeeds(DEFAULT_SEEDS) }}
          />

          {system && (
            <motion.p
              aria-hidden="true"
              className={styles.separator}
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={SPRING.gentle}
            >
              {'╌'.repeat(100)}
            </motion.p>
          )}
        </div>

        <ColorSystemPanel
          seeds={seeds}
          palette={palette}
          onSeedChange={handleSeedChange}
        />

        <TypographyPanel
          typography={system?.typography}
          spacing={system?.spacing}
          radius={system?.radius}
          primaryColor={seeds.primary}
        />

        <MotionPanel motion={system?.motion} />

        <ComponentPreview palette={palette} />

        <ExportPanel seeds={seeds} palette={palette} system={system} />
      </main>
    </div>
  )
}
