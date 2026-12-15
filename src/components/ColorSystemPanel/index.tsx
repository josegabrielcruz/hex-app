'use client'

import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import { passingPairs, contrastRatio } from '@/lib/contrast'
import type { UseMultiPaletteResult } from '@/hooks/useMultiPalette'
import type { ColorStop, MultiSeeds } from '@/types'
import styles from './ColorSystemPanel.module.css'

type ScaleName = keyof MultiSeeds
type ScaleMode = 'light' | 'dark'

const SCALE_NAMES: ScaleName[] = ['primary', 'secondary', 'neutral']

// ─── Stop block ───────────────────────────────────────────────────────────────

function StopBlock({ stop, isFirst, isLast }: { stop: ColorStop; isFirst: boolean; isLast: boolean }) {
  return (
    <div
      className={styles.stop}
      style={{
        backgroundColor: stop.hex,
        borderRadius: isFirst ? 'var(--radius-sm) 0 0 var(--radius-sm)'
                    : isLast  ? '0 var(--radius-sm) var(--radius-sm) 0'
                    : '0',
      }}
      title={`${stop.step}: ${stop.hex}`}
      aria-label={`Step ${stop.step}: ${stop.hex}`}
    >
      <span
        className={styles.stopLabel}
        style={{ color: stop.oklch.l > 0.5 ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.85)' }}
      >
        {stop.step}
      </span>
    </div>
  )
}

// ─── Seed picker ──────────────────────────────────────────────────────────────

function SeedPicker({ seed, onChange }: { seed: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState(seed)
  const colorInputRef = useRef<HTMLInputElement>(null)

  const handleBlur = useCallback(() => {
    const trimmed = draft.trim()
    const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
    if (/^#[0-9a-f]{6}$/i.test(normalized)) {
      onChange(normalized.toLowerCase())
    } else {
      setDraft(seed) // reset if invalid
    }
  }, [draft, seed, onChange])

  // Keep draft in sync when seed changes externally
  if (draft !== seed && document.activeElement !== colorInputRef.current) {
    setDraft(seed)
  }

  return (
    <div className={styles.seedPicker}>
      {/* Swatch button — triggers native color picker */}
      <button
        className={styles.seedSwatch}
        style={{ backgroundColor: seed }}
        onClick={() => colorInputRef.current?.click()}
        aria-label="Open color picker"
        title="Click to pick color"
      />
      {/* Hidden native color input */}
      <input
        ref={colorInputRef}
        type="color"
        value={seed}
        onChange={e => { onChange(e.target.value); setDraft(e.target.value) }}
        className={styles.colorInput}
        tabIndex={-1}
        aria-hidden="true"
      />
      {/* Editable hex text */}
      <input
        type="text"
        className={styles.hexInput}
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
        maxLength={7}
        spellCheck={false}
        aria-label="Hex color value"
      />
    </div>
  )
}

// ─── Scale display ────────────────────────────────────────────────────────────

interface ScaleDisplayProps {
  name: ScaleName
  seed: string
  palette: UseMultiPaletteResult[ScaleName]
  mode: ScaleMode
  onSeedChange: (hex: string) => void
  staggerDelay: number
}

function ScaleDisplay({ name, seed, palette, mode, onSeedChange, staggerDelay }: ScaleDisplayProps) {
  const stops = mode === 'light' ? palette.lightScale.stops : palette.darkScale.stops
  const aaCount = passingPairs(palette.contrastMatrix, 'AA').length

  return (
    <motion.div
      className={styles.scale}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING.gentle, delay: staggerDelay }}
    >
      <div className={styles.scaleHeader}>
        <span className={styles.scaleName}>{name}</span>
        <SeedPicker seed={seed} onChange={onSeedChange} />
        <span className={styles.aaCount} title="WCAG AA passing pairs (this scale)">
          {aaCount} AA
        </span>
      </div>

      <div className={styles.stopRow} role="list" aria-label={`${name} color scale`}>
        {stops.map((stop, i) => (
          <StopBlock
            key={stop.step}
            stop={stop}
            isFirst={i === 0}
            isLast={i === stops.length - 1}
          />
        ))}
      </div>
    </motion.div>
  )
}

// ─── Accessibility pairings ──────────────────────────────────────────────────

function AccessibilitySection({ palette, mode }: { palette: UseMultiPaletteResult; mode: ScaleMode }) {
  const pScale = mode === 'light' ? palette.primary.lightScale : palette.primary.darkScale
  const nScale = mode === 'light' ? palette.neutral.lightScale : palette.neutral.darkScale

  const bg   = nScale.stops[0].hex   // neutral-50: near-white in light, near-black in dark
  const p600 = pScale.stops[6].hex
  const p700 = pScale.stops[7].hex
  const p800 = pScale.stops[8].hex

  const pairings = [
    { fg: p800, bg, fgLabel: 'primary-800', bgLabel: 'bg' },
    { fg: p700, bg, fgLabel: 'primary-700', bgLabel: 'bg' },
    { fg: p600, bg, fgLabel: 'primary-600', bgLabel: 'bg' },
    { fg: bg,   bg: p600, fgLabel: 'bg',    bgLabel: 'primary-600' },
  ].map(({ fg, bg: bgColor, fgLabel, bgLabel }) => {
    const ratio = Math.round(contrastRatio(fg, bgColor) * 10) / 10
    return { fg, bgColor, fgLabel, bgLabel, ratio, passAAA: ratio >= 7.0, passAA: ratio >= 4.5 }
  })

  return (
    <div className={styles.accessSection}>
      <span className={styles.accessTitle}>accessibility</span>
      <div className={styles.accessPairs}>
        {pairings.map(({ fg, bgColor, fgLabel, bgLabel, ratio, passAAA, passAA }) => (
          <div key={`${fgLabel}-${bgLabel}`} className={styles.accessPair}>
            <span className={styles.accessSwatch} style={{ background: bgColor, color: fg }} aria-hidden="true">Aa</span>
            <span className={styles.accessLabel}>{fgLabel} / {bgLabel}</span>
            <span className={styles.accessRatio}>{ratio}:1</span>
            <span className={`${styles.accessBadge} ${passAAA ? styles.badgeAAA : passAA ? styles.badgeAA : styles.badgeFail}`}>
              {passAAA ? 'AAA' : passAA ? 'AA' : 'fail'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main panel ───────────────────────────────────────────────────────────────

interface ColorSystemPanelProps {
  seeds: MultiSeeds
  palette: UseMultiPaletteResult
  onSeedChange: (name: ScaleName, hex: string) => void
}

export function ColorSystemPanel({ seeds, palette, onSeedChange }: ColorSystemPanelProps) {
  const [mode, setMode] = useState<ScaleMode>('light')
  const prefersReduced = useReducedMotion()

  return (
    <motion.div
      className={styles.panel}
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING.gentle}
    >
      {/* Section header */}
      <div className={styles.sectionHeader}>
        <span className={styles.sectionAddr}>[0x01]</span>
        <span className={styles.sectionTitle}>color system</span>
        <span className={styles.sectionRule} aria-hidden="true" />

        {/* Light/dark scale toggle */}
        <div className={styles.modeToggle} role="group" aria-label="Scale mode">
          {(['light', 'dark'] as ScaleMode[]).map(m => (
            <button
              key={m}
              className={`${styles.modeBtn} ${mode === m ? styles.modeBtnActive : ''}`}
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Scale rows */}
      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          className={styles.scaleList}
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {SCALE_NAMES.map((name, i) => (
            <ScaleDisplay
              key={name}
              name={name}
              seed={seeds[name]}
              palette={palette[name]}
              mode={mode}
              onSeedChange={hex => onSeedChange(name, hex)}
              staggerDelay={i * 0.06}
            />
          ))}
        </motion.div>
      </AnimatePresence>

      <AccessibilitySection palette={palette} mode={mode} />
    </motion.div>
  )
}
