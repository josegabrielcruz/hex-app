'use client'

import { useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import {
  DISPLAY_FONTS, BODY_FONTS, MONO_FONTS,
  computeTypeScale, computeSpacingScale, TYPE_SAMPLES,
  googleFontUrl,
} from '@/lib/fonts'
import { SCALE_RATIO_VALUES, RADIUS_VALUES } from '@/lib/ai/schema'
import type { DesignSystem } from '@/lib/ai/schema'
import styles from './TypographyPanel.module.css'

// ─── Defaults (shown before any generation) ───────────────────────────────────

const DEFAULT_TYPOGRAPHY: DesignSystem['typography'] = {
  displayFont: 'Space Grotesk',
  bodyFont:    'Inter',
  monoFont:    'IBM Plex Mono',
  scaleRatio:  'major-third',
  reasoning:   '',
}
const DEFAULT_SPACING: DesignSystem['spacing'] = { baseUnit: 8, density: 'comfortable' }
const DEFAULT_RADIUS: DesignSystem['radius']   = 'standard'

// ─── Props ────────────────────────────────────────────────────────────────────

interface TypographyPanelProps {
  typography?: DesignSystem['typography']
  spacing?: DesignSystem['spacing']
  radius?: DesignSystem['radius']
  primaryColor?: string
}

// ─── Font selector ────────────────────────────────────────────────────────────

function FontSelect({
  label, value, options, onChange,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (v: string) => void
}) {
  return (
    <div className={styles.fontRow}>
      <span className={styles.fontLabel}>{label}</span>
      <select
        className={styles.fontSelect}
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-label={`${label} font`}
      >
        {options.map(f => <option key={f} value={f}>{f}</option>)}
      </select>
    </div>
  )
}

// ─── Radius shapes ────────────────────────────────────────────────────────────

function RadiusShapes({ preset, color }: { preset: DesignSystem['radius']; color: string }) {
  const vals = RADIUS_VALUES[preset]
  const shapes: Array<{ label: string; px: number }> = [
    { label: 'sm',   px: vals.sm },
    { label: 'base', px: vals.base },
    { label: 'lg',   px: vals.lg },
    { label: 'full', px: 9999 },
  ]

  return (
    <div className={styles.radiusRow}>
      {shapes.map(({ label, px }) => (
        <div key={label} className={styles.radiusItem}>
          <div
            className={styles.radiusShape}
            style={{
              borderRadius: Math.min(px, 32),
              backgroundColor: `${color}20`,
              borderColor: `${color}60`,
            }}
            aria-label={`${label}: ${px >= 9999 ? '9999px' : `${px}px`}`}
          />
          <span className={styles.radiusLabel}>{label}</span>
          <span className={styles.radiusPx}>{px >= 9999 ? '9999px' : `${px}px`}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function TypographyPanel({
  typography = DEFAULT_TYPOGRAPHY,
  spacing    = DEFAULT_SPACING,
  radius     = DEFAULT_RADIUS,
  primaryColor = '#2563eb',
}: TypographyPanelProps) {
  const prefersReduced = useReducedMotion()

  // Local overrides — start from AI suggestion, editable by user
  const [displayFont, setDisplayFont] = useState(typography.displayFont)
  const [bodyFont,    setBodyFont]    = useState(typography.bodyFont)
  const [monoFont,    setMonoFont]    = useState(typography.monoFont)

  // Sync to new AI suggestion when prop changes
  useEffect(() => { setDisplayFont(typography.displayFont) }, [typography.displayFont])
  useEffect(() => { setBodyFont(typography.bodyFont) },       [typography.bodyFont])
  useEffect(() => { setMonoFont(typography.monoFont) },       [typography.monoFont])

  // Load Google Fonts dynamically for the selected display/body fonts
  useEffect(() => {
    const toLoad = [displayFont, bodyFont, monoFont]
    for (const font of toLoad) {
      const id = `gf-${font.replace(/\s+/g, '-').toLowerCase()}`
      if (typeof document !== 'undefined' && !document.getElementById(id)) {
        const link = document.createElement('link')
        link.id   = id
        link.rel  = 'stylesheet'
        link.href = googleFontUrl(font)
        document.head.appendChild(link)
      }
    }
  }, [displayFont, bodyFont, monoFont])

  const ratio     = SCALE_RATIO_VALUES[typography.scaleRatio]
  const typeScale = computeTypeScale(ratio)
  const spacingScale = computeSpacingScale(spacing.baseUnit as 4 | 8)
  const maxBarPx  = spacingScale[spacingScale.length - 1].px

  return (
    <motion.div
      className={styles.panel}
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING.gentle}
    >
      {/* ── 0x02 typography ───────────────────────────────────────── */}
      <div className={styles.sectionHeader}>
        <span className={styles.sectionAddr}>[0x02]</span>
        <span className={styles.sectionTitle}>typography</span>
        <span className={styles.sectionRule} aria-hidden="true" />
      </div>

      {/* Font selectors */}
      <div className={styles.fontSelectors}>
        <FontSelect label="display" value={displayFont} options={DISPLAY_FONTS} onChange={setDisplayFont} />
        <FontSelect label="body"    value={bodyFont}    options={BODY_FONTS}    onChange={setBodyFont} />
        <FontSelect label="mono"    value={monoFont}    options={MONO_FONTS}    onChange={setMonoFont} />
        <div className={styles.fontRow}>
          <span className={styles.fontLabel}>scale</span>
          <span className={styles.fontValue}>{typography.scaleRatio} (×{ratio.toFixed(3)})</span>
        </div>
      </div>

      {/* Type scale */}
      <div className={styles.typeScale} aria-label="Type scale preview">
        {[...typeScale].reverse().map(({ name, px }) => {
          const isDisplay = px >= 25
          const font = isDisplay ? displayFont : (name === 'xs' ? monoFont : bodyFont)
          return (
            <div key={name} className={styles.typeRow}>
              <div className={styles.typeMeta}>
                <span className={styles.typeStep}>{name}</span>
                <span className={styles.typePx}>{px}px</span>
              </div>
              <p
                className={styles.typeSample}
                style={{ fontSize: `${px}px`, fontFamily: `'${font}', system-ui, sans-serif` }}
              >
                {TYPE_SAMPLES[name]}
              </p>
            </div>
          )
        })}
      </div>

      {/* ── 0x03 spacing + radius ─────────────────────────────────── */}
      <div className={`${styles.sectionHeader} ${styles.sectionHeaderGap}`}>
        <span className={styles.sectionAddr}>[0x03]</span>
        <span className={styles.sectionTitle}>spacing + radius</span>
        <span className={styles.sectionRule} aria-hidden="true" />
      </div>

      {/* Spacing meta */}
      <div className={styles.spacingMeta}>
        <span className={styles.spacingMetaItem}>base unit: {spacing.baseUnit}px</span>
        <span className={styles.spacingMetaDot} aria-hidden="true">·</span>
        <span className={styles.spacingMetaItem}>density: {spacing.density}</span>
      </div>

      {/* Spacing bars */}
      <div className={styles.spacingScale} aria-label="Spacing scale">
        {spacingScale.map(({ label, px }) => (
          <div key={px} className={styles.spacingRow}>
            <div className={styles.spacingRowMeta}>
              <span className={styles.spacingLabel}>{label}</span>
              <span className={styles.spacingPx}>{px}px</span>
            </div>
            <div className={styles.spacingBarTrack}>
              <div
                className={styles.spacingBar}
                style={{ width: `${(px / maxBarPx) * 100}%` }}
                aria-label={`${px}px`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Radius shapes */}
      <div className={styles.radiusSection}>
        <span className={styles.radiusPreset}>preset: {radius}</span>
        <RadiusShapes preset={radius} color={primaryColor} />
      </div>
    </motion.div>
  )
}
