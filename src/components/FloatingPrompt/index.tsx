'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import type { GenerateStatus } from '@/hooks/useConversation'
import styles from './FloatingPrompt.module.css'

interface FloatingPromptProps {
  status: GenerateStatus
  onSend: (brief: string) => void
  onScrollToTerminal: () => void
}

export function FloatingPrompt({ status, onSend, onScrollToTerminal }: FloatingPromptProps) {
  const [brief, setBrief] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const isActive = status === 'loading' || status === 'streaming'

  // Grab focus when the bar appears
  useEffect(() => { inputRef.current?.focus() }, [])

  const handleSubmit = useCallback(() => {
    const trimmed = brief.trim()
    if (!trimmed || isActive) return
    setBrief('')
    onSend(trimmed)
    onScrollToTerminal()
  }, [brief, isActive, onSend, onScrollToTerminal])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSubmit()
  }, [handleSubmit])

  return (
    <motion.div
      className={styles.bar}
      initial={{ y: 56, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 56, opacity: 0 }}
      transition={SPRING.default}
      role="complementary"
      aria-label="Quick refine input"
    >
      <div className={styles.inner}>
        <span className={styles.prefix} aria-hidden="true">&gt;</span>
        <input
          ref={inputRef}
          className={styles.input}
          type="text"
          value={brief}
          onChange={e => setBrief(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="refine further..."
          autoComplete="off"
          spellCheck={false}
          disabled={isActive}
          aria-label="Refine brief"
        />
        {isActive && (
          <span className={styles.statusDot} aria-live="polite">↯</span>
        )}
        {brief.trim() && !isActive && (
          <button
            className={styles.submitBtn}
            onClick={handleSubmit}
            aria-label="Send refinement"
          >
            ↵
          </button>
        )}
      </div>
    </motion.div>
  )
}
