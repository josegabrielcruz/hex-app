'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import { useTheme } from '@/hooks/useTheme'
import { useMultiPalette } from '@/hooks/useMultiPalette'
import { useConversation } from '@/hooks/useConversation'
import { useSavedSystems, decodeSystemFromUrl } from '@/hooks/useSavedSystems'
import { ConversationTerminal } from '@/components/ConversationTerminal'
import { FloatingPrompt } from '@/components/FloatingPrompt'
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
  const { turns, currentSystem, status, partialSeeds, error, send, clear } = useConversation()
  const [seeds, setSeeds] = useState<MultiSeeds>(DEFAULT_SEEDS)
  const { saved, save, remove } = useSavedSystems()

  // Hydrate from ?s= share URL on first mount
  useEffect(() => {
    const decoded = decodeSystemFromUrl()
    if (!decoded) return
    setSeeds(decoded.seeds)
    const url = new URL(window.location.href)
    url.searchParams.delete('s')
    window.history.replaceState(null, '', url.toString())
  }, [])

  // Sync seeds whenever a new system lands
  useEffect(() => {
    if (currentSystem) {
      setSeeds({
        primary:   currentSystem.primary.hex,
        secondary: currentSystem.secondary.hex,
        neutral:   currentSystem.neutral.hex,
      })
    }
  }, [currentSystem])

  const handleSeedChange = useCallback((name: keyof MultiSeeds, hex: string) => {
    setSeeds(prev => ({ ...prev, [name]: hex }))
  }, [])

  const handleSave = useCallback(() => {
    const lastTurn = turns[turns.length - 1]
    if (currentSystem && lastTurn) save(lastTurn.brief, seeds, currentSystem)
  }, [currentSystem, turns, seeds, save])

  const handleRestore = useCallback((entry: SavedSystem) => {
    setSeeds(entry.seeds)
  }, [])

  const palette = useMultiPalette(seeds)
  const prefersReduced = useReducedMotion()

  const briefRef = useRef<HTMLDivElement>(null)
  const [briefInView, setBriefInView] = useState(true)

  const scrollToTerminal = useCallback(() => {
    briefRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])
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
          {currentSystem && turns.length > 0 && (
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
          <h1 className={styles.tagline}>&gt; ai design system studio</h1>

          <SavedSystemsPanel
            saved={saved}
            onRestore={handleRestore}
            onDelete={remove}
          />

          <ConversationTerminal
            turns={turns}
            status={status}
            partialSeeds={partialSeeds}
            error={error}
            onSend={send}
            onClear={() => { clear(); setSeeds(DEFAULT_SEEDS) }}
          />

          {currentSystem && (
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
          typography={currentSystem?.typography}
          spacing={currentSystem?.spacing}
          radius={currentSystem?.radius}
          primaryColor={seeds.primary}
        />

        <MotionPanel motion={currentSystem?.motion} />

        <ComponentPreview palette={palette} />

        <ExportPanel seeds={seeds} palette={palette} system={currentSystem} />
      </main>

      <AnimatePresence>
        {!briefInView && turns.length > 0 && (
          <FloatingPrompt
            status={status}
            onSend={send}
            onScrollToTerminal={scrollToTerminal}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
