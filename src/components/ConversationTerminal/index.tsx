'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import type { GenerateStatus, ConversationTurn } from '@/hooks/useConversation'
import type { MultiSeeds } from '@/types'
import styles from './ConversationTerminal.module.css'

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

// ─── Chip pools per axis ──────────────────────────────────────────────────────

const CHIP_COLOR  = ['make it warmer', 'try a monochromatic palette', 'increase contrast', 'go darker and moodier']
const CHIP_MOTION = ['make it snappier', 'more playful', 'slow and deliberate']
const CHIP_TONE   = ['more trustworthy', 'more energetic', 'more minimal', 'bolder and louder']

// Sentinel label + full query for the first-turn explain chip
const CHIP_EXPLAIN       = 'explain the design decisions'
const CHIP_EXPLAIN_QUERY = 'explain the design decisions you made — what does each choice say about the brand, and what should I know as a designer reviewing this system?'

function getFollowUpChips(turnIndex: number, isFirstTurn: boolean): string[] {
  const chips = [
    CHIP_COLOR[turnIndex  % CHIP_COLOR.length],
    CHIP_MOTION[turnIndex % CHIP_MOTION.length],
    CHIP_TONE[turnIndex   % CHIP_TONE.length],
  ]
  if (isFirstTurn) chips.push(CHIP_EXPLAIN)
  return chips
}

const EXAMPLES = [
  'a fintech app for Gen Z investors',
  'a mindfulness and meditation app',
  'a social platform for sharing music',
  'a productivity tool for remote teams',
]

// ─── TurnBlock ────────────────────────────────────────────────────────────────

interface SeedRowProps { label: string; hex: string }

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

interface TurnBlockProps {
  turn: ConversationTurn
  isActive: boolean
  onRestore: () => void
}

function TurnBlock({ turn, isActive, onRestore }: TurnBlockProps) {
  const { system } = turn
  return (
    <div className={styles.turnBlock}>
      <div className={styles.promptRow}>
        <span className={styles.promptPrefix} aria-hidden="true">&gt;</span>
        <span className={styles.echoText}>{turn.brief}</span>
      </div>
      <div className={styles.aiContent}>
        <div className={styles.statusRow}>
          <span className={styles.statusLine}>∎ complete</span>
          {isActive
            ? <span className={styles.activeIndicator}>● viewing</span>
            : <button className={styles.restoreBtn} onClick={onRestore} aria-label="Restore this direction">↺ use this</button>
          }
        </div>
        <div className={styles.seedGrid} aria-label={`Turn seeds: ${turn.brief}`}>
          <SeedRow label="primary"   hex={system.primary.hex} />
          <SeedRow label="secondary" hex={system.secondary.hex} />
          <SeedRow label="neutral"   hex={system.neutral.hex} />
          <div className={styles.seedRow}>
            <span className={styles.seedLabel}>spring</span>
            <span className={styles.seedMeta}>{system.motion.springPreset}</span>
          </div>
        </div>
        <p className={styles.commentary}>{turn.system.commentary}</p>
      </div>
    </div>
  )
}

interface StreamingBlockProps {
  brief: string
  partialSeeds: Partial<MultiSeeds>
  isLoading: boolean
}

function StreamingBlock({ brief, partialSeeds, isLoading }: StreamingBlockProps) {
  return (
    <div className={styles.turnBlock}>
      <div className={styles.promptRow}>
        <span className={styles.promptPrefix} aria-hidden="true">&gt;</span>
        <span className={styles.echoText}>{brief}</span>
      </div>
      <div className={styles.aiContent}>
        <span className={`${styles.statusLine} ${styles.statusStreaming}`}>
          ↯ {isLoading ? 'loading' : 'generating'}
        </span>
        <div className={styles.seedGrid}>
          <AnimatePresence>
            {partialSeeds.primary   && <SeedRow key="p" label="primary"   hex={partialSeeds.primary} />}
            {partialSeeds.secondary && <SeedRow key="s" label="secondary" hex={partialSeeds.secondary} />}
            {partialSeeds.neutral   && <SeedRow key="n" label="neutral"   hex={partialSeeds.neutral} />}
          </AnimatePresence>
        </div>
        {!isLoading && <AsciiProgress className={styles.progressBar} />}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface ConversationTerminalProps {
  turns: ConversationTurn[]
  status: GenerateStatus
  partialSeeds: Partial<MultiSeeds>
  error: string | null
  onSend: (brief: string) => void
  onClear: () => void
  activeSystemId?: string | null
  onRestoreTurn?: (turnId: string) => void
}

export function ConversationTerminal({
  turns,
  status,
  partialSeeds,
  error,
  onSend,
  onClear,
  activeSystemId,
  onRestoreTurn,
}: ConversationTerminalProps) {
  const [brief, setBrief]               = useState('')
  const [streamingBrief, setStreamingBrief] = useState('')
  const inputRef  = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const prefersReduced = useReducedMotion()

  const isActive = status === 'loading' || status === 'streaming'
  const isDone   = status === 'done'
  const hasTurns = turns.length > 0

  // Clear streaming brief once complete or errored
  useEffect(() => {
    if (isDone || status === 'error') setStreamingBrief('')
  }, [status, isDone])

  // Auto-scroll thread bottom on new turns or streaming activity
  useEffect(() => {
    if (prefersReduced) return
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [turns.length, isActive, prefersReduced])

  const handleSubmit = useCallback(() => {
    const trimmed = brief.trim()
    if (!trimmed || isActive) return
    setStreamingBrief(trimmed)
    setBrief('')
    onSend(trimmed)
  }, [brief, isActive, onSend])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSubmit()
  }, [handleSubmit])

  const handleChip = useCallback((chip: string) => {
    if (isActive) return
    const query = chip === CHIP_EXPLAIN ? CHIP_EXPLAIN_QUERY : chip
    setStreamingBrief(chip)
    onSend(query)
  }, [isActive, onSend])

  const handleClear = useCallback(() => {
    setBrief('')
    setStreamingBrief('')
    onClear()
    setTimeout(() => inputRef.current?.focus(), 50)
  }, [onClear])

  // Auto-focus on mount
  useEffect(() => { inputRef.current?.focus() }, [])

  const chips = isDone && hasTurns
    ? getFollowUpChips(turns.length - 1, turns.length === 1)
    : !hasTurns && !isActive
    ? EXAMPLES
    : null

  const chipsLabel = hasTurns ? 'refine:' : 'try:'

  return (
    <div className={styles.terminal}>
      <div className={styles.terminalHeader}>
        <span className={styles.terminalLabel}>hex::stdin</span>
        {hasTurns && (
          <button className={styles.clearBtn} onClick={handleClear} aria-label="Clear conversation">
            ✕ clear
          </button>
        )}
      </div>

      {/* ── Scrollable thread ──────────────────────────────────────────── */}
      <div className={styles.thread} role="log" aria-label="Conversation thread" aria-live="polite">

        {!hasTurns && !isActive && !streamingBrief && (
          <p className={styles.hint}>describe a direction or ask a design question. hex gives you a system to react to.</p>
        )}

        {turns.map(turn => (
          <TurnBlock
            key={turn.id}
            turn={turn}
            isActive={turn.id === activeSystemId}
            onRestore={() => onRestoreTurn?.(turn.id)}
          />
        ))}

        {/* In-flight turn — shown while streaming, before it lands in turns[] */}
        <AnimatePresence>
          {(isActive || streamingBrief) && streamingBrief && (
            <motion.div
              key="streaming"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <StreamingBlock
                brief={streamingBrief}
                partialSeeds={partialSeeds}
                isLoading={status === 'loading'}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* ── Input area ─────────────────────────────────────────────────── */}
      <div className={styles.inputArea}>
        <div className={styles.inputRow}>
          <span className={styles.promptPrefix} aria-hidden="true">&gt;</span>
          <input
            ref={inputRef}
            className={styles.promptInput}
            type="text"
            value={brief}
            onChange={e => setBrief(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={hasTurns ? 'refine further...' : 'a bold fintech app for Gen Z investors...'}
            autoComplete="off"
            spellCheck={false}
            disabled={isActive}
            aria-label={hasTurns ? 'Follow-up brief' : 'Brand brief'}
          />
          {brief.trim() && !isActive && (
            <button
              className={styles.submitBtn}
              onClick={handleSubmit}
              aria-label="Send"
            >
              ↵
            </button>
          )}
        </div>

        <AnimatePresence>
          {error && (
            <motion.p
              className={styles.errorMsg}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={SPRING.stiff}
            >
              ! {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* ── Chips footer ───────────────────────────────────────────────── */}
      <AnimatePresence>
        {chips && (
          <motion.div
            className={styles.chipsFooter}
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={SPRING.gentle}
          >
            <span className={styles.chipsLabel}>{chipsLabel}</span>
            {chips.map((chip, i) => {
              const isExplain = chip === CHIP_EXPLAIN
              return (
                <motion.button
                  key={chip}
                  className={`${styles.chip} ${isExplain ? styles.chipExplain : ''}`}
                  onClick={() => handleChip(chip)}
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING.default, delay: i * 0.05 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {isExplain ? '? ' : '> '}{chip}
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
