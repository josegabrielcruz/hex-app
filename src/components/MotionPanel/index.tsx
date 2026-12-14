'use client'

import { useState, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { SPRING as SPRING_CONFIGS } from '@/lib/springs'
import { MotionDemo } from '@/components/MotionDemo'
import type { DesignSystem } from '@/lib/ai/schema'
import styles from './MotionPanel.module.css'

// ─── Static metadata ─────────────────────────────────────────────────────────

type SpringPreset = DesignSystem['motion']['springPreset']
type DurationScale = DesignSystem['motion']['durationScale']

const SPRING_META: Record<SpringPreset, { zeta: number; description: string }> = {
  default: { zeta: 1.0,  description: 'modals, drawers, standard reveals' },
  gentle:  { zeta: 1.3,  description: 'large panels, background elements' },
  wobbly:  { zeta: 0.45, description: 'badge pops, playful microinteractions' },
  stiff:   { zeta: 1.1,  description: 'buttons, toggles, quick selections' },
  slow:    { zeta: 2.8,  description: 'full-page transitions, deliberate' },
  bouncy:  { zeta: 0.32, description: 'maximum bounce; use sparingly' },
}

const DURATIONS = [
  { name: 'instant', ms: 50  },
  { name: 'fast',    ms: 150 },
  { name: 'base',    ms: 250 },
  { name: 'slow',    ms: 400 },
  { name: 'lazy',    ms: 600 },
] as const

const RECOMMENDED_DURATIONS: Record<DurationScale, string[]> = {
  fast: ['instant', 'fast'],
  base: ['fast', 'base', 'slow'],
  slow: ['slow', 'lazy'],
}

const BEZIER_PRESETS = [
  { name: '--ease-out-expo',   values: [0.16, 1, 0.3, 1] as const,              desc: 'snappy entrances' },
  { name: '--ease-out-quart',  values: [0.25, 1, 0.5, 1] as const,              desc: 'smooth exits' },
  { name: '--ease-out-back',   values: [0.175, 0.885, 0.32, 1.275] as const,    desc: 'slight overshoot' },
  { name: '--ease-anticipate', values: [0.38, -0.4, 0.54, 1.25] as const,       desc: 'pull-back then launch' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function bezierSvgPath(c1x: number, c1y: number, c2x: number, c2y: number, size = 56): string {
  const s = size
  // Map bezier control points into SVG coords (y axis inverted, clamped for display)
  const p1x = c1x * s
  const p1y = s - c1y * s
  const p2x = c2x * s
  const p2y = s - c2y * s
  return `M 0 ${s} C ${p1x.toFixed(1)} ${p1y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} ${s} 0`
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }, [text])

  return (
    <button className={styles.copyBtn} onClick={handleCopy} aria-label={`Copy ${label}`}>
      {copied ? '∎ copied' : 'copy config'}
    </button>
  )
}

// ─── Main panel ───────────────────────────────────────────────────────────────

interface MotionPanelProps {
  motion?: DesignSystem['motion']
}

const DEFAULT_MOTION: DesignSystem['motion'] = {
  springPreset:  'default',
  durationScale: 'base',
  reasoning:     '',
}

export function MotionPanel({ motion: motionConfig = DEFAULT_MOTION }: MotionPanelProps) {
  const prefersReduced = useReducedMotion()
  const { springPreset, durationScale } = motionConfig
  const meta = SPRING_META[springPreset]
  const config = SPRING_CONFIGS[springPreset]
  const recommended = RECOMMENDED_DURATIONS[durationScale]

  const springConfigStr = `{ type: 'spring', stiffness: ${config.stiffness}, damping: ${config.damping}, mass: ${config.mass} }`
  const settleUrl = 'https://josegabrielcruz.github.io/settle/'

  return (
    <motion.div
      className={styles.panel}
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_CONFIGS.gentle}
    >
      {/* Section header */}
      <div className={styles.sectionHeader}>
        <span className={styles.sectionAddr}>[0x04]</span>
        <span className={styles.sectionTitle}>motion</span>
        <span className={styles.sectionRule} aria-hidden="true" />
      </div>

      {/* Spring preset card */}
      <div className={styles.springCard}>
        <div className={styles.springInfo}>
          <div className={styles.springRow}>
            <span className={styles.springLabel}>preset</span>
            <span className={styles.springValue}>{springPreset}</span>
          </div>
          <div className={styles.springRow}>
            <span className={styles.springLabel}>ζ</span>
            <span className={styles.springValue}>{meta.zeta.toFixed(2)}</span>
            <span className={styles.springDesc}>{meta.description}</span>
          </div>
          <div className={styles.springParams}>
            <span className={styles.param}><span className={styles.paramLabel}>stiffness</span> {config.stiffness}</span>
            <span className={styles.param}><span className={styles.paramLabel}>damping</span> {config.damping}</span>
            <span className={styles.param}><span className={styles.paramLabel}>mass</span> {config.mass}</span>
          </div>
          <div className={styles.springActions}>
            <CopyButton text={springConfigStr} label="spring config" />
            <a
              className={styles.settleLink}
              href={settleUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              tune in Settle
            </a>
          </div>
        </div>

        {/* Motion demo */}
        <div className={styles.motionWrapper}>
          <MotionDemo springPreset={springPreset} />
        </div>
      </div>

      {/* Duration scale */}
      <div className={styles.durationSection}>
        <div className={styles.subHeader}>
          <span className={styles.subLabel}>duration scale</span>
          <span className={styles.subNote}>recommended: {durationScale}</span>
        </div>
        <div className={styles.durationList}>
          {DURATIONS.map(({ name, ms }) => {
            const isRecommended = recommended.includes(name)
            return (
              <div
                key={name}
                className={`${styles.durationRow} ${isRecommended ? styles.durationRowActive : ''}`}
                style={{ '--dur': `${ms}ms` } as React.CSSProperties}
              >
                <span className={styles.durationName}>{name}</span>
                <span className={styles.durationMs}>{ms}ms</span>
                <div className={styles.durationTrack} aria-hidden="true">
                  <div className={styles.durationBar} />
                </div>
                {isRecommended && <span className={styles.durationStar} aria-label="recommended">◆</span>}
              </div>
            )
          })}
        </div>
      </div>

      {/* Bezier curve swatches */}
      <div className={styles.bezierSection}>
        <div className={styles.subHeader}>
          <span className={styles.subLabel}>bezier presets</span>
        </div>
        <div className={styles.bezierList}>
          {BEZIER_PRESETS.map(({ name, values, desc }) => {
            const [c1x, c1y, c2x, c2y] = values
            const cssValue = `cubic-bezier(${values.join(', ')})`
            return (
              <div key={name} className={styles.bezierRow}>
                {/* SVG curve preview */}
                <svg
                  className={styles.bezierCurve}
                  viewBox="-4 -12 64 72"
                  aria-hidden="true"
                >
                  <path
                    d={bezierSvgPath(c1x, c1y, c2x, c2y)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <div className={styles.bezierInfo}>
                  <span className={styles.bezierName}>{name}</span>
                  <span className={styles.bezierValues}>{cssValue}</span>
                  <span className={styles.bezierDesc}>{desc}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
