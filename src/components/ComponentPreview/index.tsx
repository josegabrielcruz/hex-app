'use client'

import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import type { UseMultiPaletteResult } from '@/hooks/useMultiPalette'
import styles from './ComponentPreview.module.css'

type PreviewMode = 'light' | 'dark'

// ─── Token mapping ────────────────────────────────────────────────────────────

function getPreviewVars(palette: UseMultiPaletteResult, mode: PreviewMode): React.CSSProperties {
  const p = mode === 'light' ? palette.primary.lightScale   : palette.primary.darkScale
  const s = mode === 'light' ? palette.secondary.lightScale : palette.secondary.darkScale
  const n = mode === 'light' ? palette.neutral.lightScale   : palette.neutral.darkScale

  return mode === 'light' ? {
    '--preview-bg':              n.stops[0].hex,   // step 50
    '--preview-surface':         n.stops[1].hex,   // step 100
    '--preview-border':          n.stops[2].hex,   // step 200
    '--preview-text':            n.stops[9].hex,   // step 900
    '--preview-text-muted':      n.stops[5].hex,   // step 500
    '--preview-accent':          p.stops[6].hex,   // step 600 — peak chroma
    '--preview-accent-hover':    p.stops[7].hex,   // step 700
    '--preview-accent-muted':    p.stops[1].hex,   // step 100 — tinted bg for badges
    '--preview-accent-text':     p.stops[0].hex,   // step 50
    '--preview-secondary':       s.stops[6].hex,   // secondary step 600
    '--preview-secondary-hover': s.stops[7].hex,   // secondary step 700
    '--preview-secondary-muted': s.stops[1].hex,   // secondary step 100 — badge bg
  } as React.CSSProperties : {
    '--preview-bg':              n.stops[0].hex,   // dark step 50 (deep bg)
    '--preview-surface':         n.stops[1].hex,   // dark step 100
    '--preview-border':          n.stops[3].hex,   // dark step 300 (visible border)
    '--preview-text':            n.stops[10].hex,  // dark step 950 (near-white)
    '--preview-text-muted':      n.stops[8].hex,   // dark step 800
    '--preview-accent':          p.stops[7].hex,   // dark step 700 — peak chroma
    '--preview-accent-hover':    p.stops[8].hex,   // dark step 800
    '--preview-accent-muted':    p.stops[1].hex,   // dark step 100 — tinted bg
    '--preview-accent-text':     p.stops[10].hex,  // dark step 950
    '--preview-secondary':       s.stops[7].hex,   // secondary dark step 700
    '--preview-secondary-hover': s.stops[8].hex,   // secondary dark step 800
    '--preview-secondary-muted': s.stops[1].hex,   // secondary dark step 100
  } as React.CSSProperties
}

// ─── Main component ───────────────────────────────────────────────────────────

interface ComponentPreviewProps {
  palette: UseMultiPaletteResult
}

export function ComponentPreview({ palette }: ComponentPreviewProps) {
  const [mode, setMode] = useState<PreviewMode>('light')
  const prefersReduced = useReducedMotion()

  const previewVars = getPreviewVars(palette, mode)

  return (
    <motion.div
      className={styles.panel}
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING.gentle}
    >
      {/* Section header */}
      <div className={styles.sectionHeader}>
        <span className={styles.sectionAddr}>[0x05]</span>
        <span className={styles.sectionTitle}>components</span>
        <span className={styles.sectionRule} aria-hidden="true" />

        {/* Light/dark toggle */}
        <div className={styles.modeToggle} role="group" aria-label="Preview mode">
          {(['light', 'dark'] as PreviewMode[]).map(m => (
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

      {/* Themed preview canvas */}
      <div
        className={styles.canvas}
        style={previewVars}
        aria-label="Component preview"
      >
        {/* Content card */}
        <div className={styles.card}>
          <div className={styles.badgeRow}>
            <span className={styles.badge}>Design system</span>
            <span className={styles.badgeSecondary}>v1.0</span>
          </div>
          <h3 className={styles.cardTitle}>Build with confidence</h3>
          <p className={styles.cardText}>
            Consistent, accessible interfaces from a single source of truth. Generated from your brand.
          </p>
          <div className={styles.cardActions}>
            <button className={styles.btnPrimary}>Get started</button>
            <button className={styles.btnGhost}>Learn more</button>
          </div>
        </div>

        {/* Form row */}
        <div className={styles.form}>
          <label className={styles.formLabel} htmlFor="preview-email">
            Stay updated
          </label>
          <div className={styles.formRow}>
            <input
              id="preview-email"
              className={styles.input}
              type="email"
              placeholder="your@email.com"
              readOnly
              aria-label="Email address"
            />
            <button className={styles.btnPrimary}>Subscribe</button>
          </div>
        </div>

        {/* Skeleton loader rows */}
        <div className={styles.skeletonSection} aria-busy="true" aria-label="Loading">
          <div className={styles.skeleton} style={{ width: '100%' }} />
          <div className={styles.skeleton} style={{ width: '72%' }} />
          <div className={styles.skeleton} style={{ width: '85%' }} />
        </div>
      </div>
    </motion.div>
  )
}
