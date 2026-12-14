'use client'

import { useState, useCallback, useEffect } from 'react'
import type { DesignSystem } from '@/lib/ai/schema'
import type { MultiSeeds } from '@/types'

export interface SavedSystem {
  id: string
  brief: string
  seeds: MultiSeeds
  system: DesignSystem
  savedAt: number
}

const STORAGE_KEY = 'hex:saved-systems'
const MAX_SAVED   = 10

function hashBrief(brief: string): string {
  // djb2-lite — good enough for dedup, no crypto needed
  let h = 5381
  for (let i = 0; i < brief.length; i++) h = (h * 33) ^ brief.charCodeAt(i)
  return (h >>> 0).toString(36)
}

function readStorage(): SavedSystem[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as SavedSystem[]
  } catch {
    return []
  }
}

function writeStorage(systems: SavedSystem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(systems))
}

export function useSavedSystems() {
  const [saved, setSaved] = useState<SavedSystem[]>([])

  useEffect(() => {
    setSaved(readStorage())
  }, [])

  const save = useCallback((brief: string, seeds: MultiSeeds, system: DesignSystem) => {
    setSaved(prev => {
      const id      = hashBrief(brief)
      const entry: SavedSystem = { id, brief, seeds, system, savedAt: Date.now() }
      // Replace existing entry with same brief hash, then cap at MAX_SAVED
      const filtered = prev.filter(s => s.id !== id)
      const next     = [entry, ...filtered].slice(0, MAX_SAVED)
      writeStorage(next)
      return next
    })
  }, [])

  const remove = useCallback((id: string) => {
    setSaved(prev => {
      const next = prev.filter(s => s.id !== id)
      writeStorage(next)
      return next
    })
  }, [])

  return { saved, save, remove }
}

// ─── URL encoding ─────────────────────────────────────────────────────────────

export function encodeSystemToUrl(brief: string, seeds: MultiSeeds, system: DesignSystem): string {
  const payload = JSON.stringify({ brief, seeds, system })
  const encoded = btoa(encodeURIComponent(payload))
  const url     = new URL(window.location.href)
  url.searchParams.set('s', encoded)
  return url.toString()
}

export function decodeSystemFromUrl(): { brief: string; seeds: MultiSeeds; system: DesignSystem } | null {
  if (typeof window === 'undefined') return null
  try {
    const param = new URLSearchParams(window.location.search).get('s')
    if (!param) return null
    return JSON.parse(decodeURIComponent(atob(param)))
  } catch {
    return null
  }
}
