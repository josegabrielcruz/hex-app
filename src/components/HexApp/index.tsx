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
  const [seeds, setSeeds]           = useState<MultiSeeds>(DEFAULT_SEEDS)
  const [pinnedTurnId, setPinnedTurnId] = useState<string | null>(null)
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

  // Sync seeds on new turn, auto-clear pin so latest is always shown after generation
  useEffect(() => {
    if (currentSystem) {
      setPinnedTurnId(null)
      setSeeds({
        primary:   currentSystem.primary.hex,
        secondary: currentSystem.secondary.hex,
        neutral:   currentSystem.neutral.hex,
      })
    }
  }, [currentSystem])

  // Visual restore: update seeds + pin to a past turn without touching conversation history
  const handleRestoreTurn = useCallback((turnId: string) => {
    const turn = turns.find(t => t.id === turnId)
    if (!turn) return
    setPinnedTurnId(turnId)
    setSeeds({
      primary:   turn.system.primary.hex,
      secondary: turn.system.secondary.hex,
      neutral:   turn.system.neutral.hex,
    })
  }, [turns])

  const effectiveSystem = pinnedTurnId
    ? (turns.find(t => t.id === pinnedTurnId)?.system ?? currentSystem)
    : currentSystem

  const activeSystemId = pinnedTurnId ?? turns[turns.length - 1]?.id ?? null

  const handleSeedChange = useCallback((name: keyof MultiSeeds, hex: string) => {
    setSeeds(prev => ({ ...prev, [name]: hex }))
  }, [])

  const handleSave = useCallback(() => {
    const activeTurn = pinnedTurnId
      ? turns.find(t => t.id === pinnedTurnId)
      : turns[turns.length - 1]
    if (effectiveSystem && activeTurn) save(activeTurn.brief, seeds, effectiveSystem)
  }, [effectiveSystem, pinnedTurnId, turns, seeds, save])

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
          {effectiveSystem && turns.length > 0 && (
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
          <h1 className={styles.tagline}>&gt; design thinking partner</h1>

          <AnimatePresence>
            {turns.length === 0 && (
              <motion.div
                className={styles.hero}
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ ...SPRING.gentle, delay: 0.15 }}
              >
                <p className={styles.heroPitch}>
                  describe a direction or ask a design question &mdash; hex generates a complete
                  design system to react to. refine through conversation until it&apos;s right.
                </p>
                <div className={styles.heroFeatures} aria-label="Key features">
                  {['OKLCH color scales', 'live type &amp; motion preview', 'export CSS · Tailwind · Figma'].map(f => (
                    <span key={f} className={styles.heroFeature} dangerouslySetInnerHTML={{ __html: `▪ ${f}` }} />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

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
            onClear={() => { clear(); setSeeds(DEFAULT_SEEDS); setPinnedTurnId(null) }}
            activeSystemId={activeSystemId}
            onRestoreTurn={handleRestoreTurn}
          />

          {effectiveSystem && (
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
          typography={effectiveSystem?.typography}
          spacing={effectiveSystem?.spacing}
          radius={effectiveSystem?.radius}
          primaryColor={seeds.primary}
        />

        <MotionPanel motion={effectiveSystem?.motion} />

        <ComponentPreview
          palette={palette}
          typography={effectiveSystem?.typography}
          radius={effectiveSystem?.radius}
          springPreset={effectiveSystem?.motion.springPreset}
        />

        <ExportPanel seeds={seeds} palette={palette} system={effectiveSystem} />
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
