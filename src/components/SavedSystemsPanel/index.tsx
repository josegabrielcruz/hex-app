'use client'

import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import type { SavedSystem } from '@/hooks/useSavedSystems'
import styles from './SavedSystemsPanel.module.css'

interface SavedSystemsPanelProps {
  saved: SavedSystem[]
  onRestore: (entry: SavedSystem) => void
  onDelete: (id: string) => void
}

export function SavedSystemsPanel({ saved, onRestore, onDelete }: SavedSystemsPanelProps) {
  const [shareId, setShareId]   = useState<string | null>(null)
  const prefersReduced = useReducedMotion()

  if (saved.length === 0) return null

  const handleShare = async (entry: SavedSystem) => {
    const { encodeSystemToUrl } = await import('@/hooks/useSavedSystems')
    const url = encodeSystemToUrl(entry.brief, entry.seeds, entry.system)
    await navigator.clipboard.writeText(url)
    setShareId(entry.id)
    setTimeout(() => setShareId(null), 2000)
  }

  return (
    <motion.div
      className={styles.panel}
      initial={prefersReduced ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING.gentle}
    >
      <span className={styles.label}>recent</span>

      <div className={styles.list} role="list">
        <AnimatePresence initial={false}>
          {saved.map(entry => (
            <motion.div
              key={entry.id}
              className={styles.chip}
              role="listitem"
              layout
              initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={SPRING.wobbly}
            >
              {/* Color dots */}
              <span className={styles.dots} aria-hidden="true">
                <span className={styles.dot} style={{ background: entry.seeds.primary }} />
                <span className={styles.dot} style={{ background: entry.seeds.secondary }} />
                <span className={styles.dot} style={{ background: entry.seeds.neutral }} />
              </span>

              {/* Brief label — restore on click */}
              <button
                className={styles.briefBtn}
                onClick={() => onRestore(entry)}
                title={`Restore: ${entry.brief}`}
              >
                {entry.brief.length > 32 ? `${entry.brief.slice(0, 32)}…` : entry.brief}
              </button>

              {/* Actions */}
              <span className={styles.actions}>
                <button
                  className={styles.actionBtn}
                  onClick={() => handleShare(entry)}
                  title="Copy share link"
                  aria-label="Copy share link"
                >
                  {shareId === entry.id ? '✓' : '⇗'}
                </button>
                <button
                  className={styles.actionBtn}
                  onClick={() => onDelete(entry.id)}
                  title="Remove"
                  aria-label="Remove saved system"
                >
                  ×
                </button>
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
