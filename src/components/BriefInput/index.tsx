'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import type { GenerateStatus } from '@/hooks/useSystemGenerate'
import type { MultiSeeds } from '@/types'
import styles from './BriefInput.module.css'

const BAR_LEN = 10

function AsciiProgress({ className }: { className?: string }) {
  const [fill, setFill] = useState(0)
  useEffect(() => {
    if (fill >= BAR_LEN) return
    const id = setTimeout(() => setFill(f => f + 1), 320)
    return () => clearTimeout(id)
  }, [fill])
  const bar = '▰'.repeat(fill) + '▱'.repeat(BAR_LEN - fill)
  return (
    <span className={className} aria-label="Generating" aria-live="polite">
      {bar} conjuring...
    </span>
  )
}

const EXAMPLES = [
  'a fintech app for Gen Z investors',
  'a mindfulness and meditation app',
  'a social platform for sharing music',
  'a productivity tool for remote teams',
]

interface BriefInputProps {
  status: GenerateStatus
  partialSeeds: Partial<MultiSeeds>
  strategy: string
  error: string | null
  onGenerate: (brief: string) => void
  onReset: () => void
}

interface SeedRowProps {
  label: string
  hex: string
}

function SeedRow({ label, hex }: SeedRowProps) {
  return (
    <motion.div
      className={styles.seedRow}
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={SPRING.default}
    >
      <span className={styles.seedLabel}>{label}</span>
      <span className={styles.seedHex}>{hex}</span>
      <span className={styles.seedSwatch} style={{ backgroundColor: hex }} aria-hidden="true" />
    </motion.div>
  )
}

export function BriefInput({ status, partialSeeds, strategy, error, onGenerate, onReset }: BriefInputProps) {
  const [brief, setBrief] = useState('')
  const [submittedBrief, setSubmittedBrief] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const prefersReduced = useReducedMotion()

  const isActive = status === 'loading' || status === 'streaming'
  const isDone   = status === 'done'
  const isIdle   = status === 'idle' || status === 'error'

  const handleSubmit = useCallback(() => {
    const trimmed = brief.trim()
    if (!trimmed || isActive) return
    setSubmittedBrief(trimmed)
    onGenerate(trimmed)
  }, [brief, isActive, onGenerate])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSubmit()
  }, [handleSubmit])

  const handleReset = useCallback(() => {
    setBrief('')
    setSubmittedBrief('')
    onReset()
    // Re-focus the input after reset
    setTimeout(() => inputRef.current?.focus(), 50)
  }, [onReset])

  const handleExample = useCallback((example: string) => {
    setBrief(example)
    inputRef.current?.focus()
  }, [])

  // Auto-focus on mount
  useEffect(() => { inputRef.current?.focus() }, [])

  return (
    <div className={styles.terminal}>
      <div className={styles.terminalHeader}>
        <span className={styles.terminalLabel}>hex::stdin</span>
        {!isIdle && (
          <button className={styles.resetBtn} onClick={handleReset} aria-label="Start over">
            ✕ new brief
          </button>
        )}
      </div>

      <div className={styles.terminalBody}>
        {/* ── Idle: prompt input ─────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {isIdle && (
            <motion.div
              key="input"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <p className={styles.terminalHint}>
                describe your brand. hex conjures the full system.
              </p>
              <div className={styles.promptRow}>
                <span className={styles.promptPrefix} aria-hidden="true">&gt;</span>
                <input
                  ref={inputRef}
                  className={styles.promptInput}
                  type="text"
                  value={brief}
                  onChange={e => setBrief(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="a bold fintech app for Gen Z investors..."
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Brand brief"
                />
                {brief.trim() && (
                  <button
                    className={styles.generateBtn}
                    onClick={handleSubmit}
                    aria-label="Generate design system"
                  >
                    ↵
                  </button>
                )}
              </div>

              {error && (
                <motion.p
                  className={styles.errorMsg}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SPRING.stiff}
                >
                  ! {error}
                </motion.p>
              )}
            </motion.div>
          )}

          {/* ── Active / done: output ───────────────────────────────── */}
          {!isIdle && (
            <motion.div
              key="output"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className={styles.outputArea}
            >
              {/* Echo the submitted brief */}
              <div className={styles.promptRow}>
                <span className={styles.promptPrefix} aria-hidden="true">&gt;</span>
                <span className={styles.submittedBrief}>{submittedBrief}</span>
              </div>

              {/* Status line */}
              <div className={styles.statusLine}>
                <span className={styles.statusText}>
                  {isActive ? '↯ generating' : '∎ complete'}
                </span>
              </div>

              {/* Strategy (shown when done) */}
              <AnimatePresence>
                {isDone && strategy && (
                  <motion.p
                    className={styles.strategyText}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={SPRING.gentle}
                  >
                    {strategy}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Progressive seed rows */}
              <div className={styles.seedGrid} aria-label="Color seeds">
                <AnimatePresence>
                  {partialSeeds.primary && (
                    <SeedRow key="primary" label="primary" hex={partialSeeds.primary} />
                  )}
                  {partialSeeds.secondary && (
                    <SeedRow key="secondary" label="secondary" hex={partialSeeds.secondary} />
                  )}
                  {partialSeeds.neutral && (
                    <SeedRow key="neutral" label="neutral" hex={partialSeeds.neutral} />
                  )}
                </AnimatePresence>
              </div>

              {isActive && (
                <AsciiProgress className={styles.loadingDots} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Example chips (idle only) ─────────────────────────────────── */}
      <AnimatePresence>
        {isIdle && (
          <motion.div
            className={styles.examples}
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={SPRING.gentle}
          >
            <span className={styles.examplesLabel}>try:</span>
            {EXAMPLES.map((ex, i) => (
              <motion.button
                key={ex}
                className={styles.exampleChip}
                onClick={() => handleExample(ex)}
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING.default, delay: i * 0.05 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {'> '}{ex}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
