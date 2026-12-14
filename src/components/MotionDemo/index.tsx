'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, useReducedMotion, useInView } from 'framer-motion'
import { SPRING } from '@/lib/springs'
import type { DesignSystem } from '@/lib/ai/schema'
import styles from './MotionDemo.module.css'

interface MotionDemoProps {
  springPreset?: DesignSystem['motion']['springPreset']
}

export function MotionDemo({ springPreset = 'default' }: MotionDemoProps) {
  const prefersReduced = useReducedMotion()
  const [replayKey, setReplayKey] = useState(0)
  const stageRef = useRef<HTMLDivElement>(null)
  const isInView = useInView(stageRef, { once: true, amount: 0.5 })

  // Auto-play once when stage enters viewport
  useEffect(() => { if (isInView) setReplayKey(k => k + 1) }, [isInView])

  // Replay when the preset changes so each spring's character is immediately visible
  useEffect(() => { setReplayKey(k => k + 1) }, [springPreset])

  const replay = useCallback(() => setReplayKey(k => k + 1), [])

  const transition = prefersReduced
    ? { duration: 0 }
    : SPRING[springPreset]

  const config = SPRING[springPreset]

  return (
    <div className={styles.stage} ref={stageRef}>
      <motion.div
        key={`${replayKey}-${springPreset}`}
        className={styles.card}
        initial={prefersReduced ? false : { opacity: 0, y: 28, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={transition}
      >
        <div className={styles.cardBody}>
          <div className={styles.cardRow}>
            <span className={styles.cardKey}>preset</span>
            <span className={styles.cardVal}>{springPreset}</span>
          </div>
          <div className={styles.cardRow}>
            <span className={styles.cardKey}>stiffness</span>
            <span className={styles.cardVal}>{config.stiffness}</span>
          </div>
          <div className={styles.cardRow}>
            <span className={styles.cardKey}>damping</span>
            <span className={styles.cardVal}>{config.damping}</span>
          </div>
        </div>
      </motion.div>

      <button
        className={styles.replayBtn}
        onClick={replay}
        aria-label="Replay animation"
        title="Play"
      >
        &#x25B6;
      </button>
    </div>
  )
}
