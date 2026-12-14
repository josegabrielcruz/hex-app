'use client'

import { useState, useCallback, useRef } from 'react'
import { parseDesignSystem, extractPartialSeeds } from '@/lib/ai/parseResponse'
import type { DesignSystem } from '@/lib/ai/schema'
import type { MultiSeeds } from '@/types'

export type GenerateStatus = 'idle' | 'loading' | 'streaming' | 'done' | 'error'

export interface UseSystemGenerateReturn {
  status: GenerateStatus
  system: DesignSystem | null
  /** Hex seeds extracted mid-stream — available before full system is ready */
  partialSeeds: Partial<MultiSeeds>
  error: string | null
  generate: (brief: string) => void
  reset: () => void
}

/** Returns true for questions/greetings that aren't brand descriptions. */
function looksOffTopic(brief: string): boolean {
  const lower = brief.toLowerCase().trim()
  return (
    /^(what|who|where|when|why|how|can you|please|could you|tell me|explain|write|list|give me|help)/.test(lower) ||
    lower.endsWith('?')
  )
}

export function useSystemGenerate(): UseSystemGenerateReturn {
  const [status, setStatus]           = useState<GenerateStatus>('idle')
  const [system, setSystem]           = useState<DesignSystem | null>(null)
  const [partialSeeds, setPartialSeeds] = useState<Partial<MultiSeeds>>({})
  const [error, setError]             = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setStatus('idle')
    setSystem(null)
    setPartialSeeds({})
    setError(null)
  }, [])

  const generate = useCallback(async (brief: string) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setStatus('loading')
    setSystem(null)
    setPartialSeeds({})
    setError(null)

    // Client-side off-topic guard — model still enforces it server-side
    if (looksOffTopic(brief)) {
      setError('Enter a brand description to generate a design system.')
      setStatus('error')
      return
    }

    try {
      const response = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief }),
        signal: controller.signal,
      })

      if (!response.ok) throw new Error(`Request failed (${response.status})`)
      if (!response.body) throw new Error('No response body received')

      setStatus('streaming')

      const reader  = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        accumulated += decoder.decode(value, { stream: true })

        // Extract color hex values as they appear — powers progressive swatch preview
        const seeds = extractPartialSeeds(accumulated)
        if (Object.keys(seeds).length > 0) setPartialSeeds(seeds)
      }

      const finalSystem = parseDesignSystem(accumulated)
      setSystem(finalSystem)
      setStatus('done')
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Unknown error')
      setStatus('error')
    }
  }, [])

  return { status, system, partialSeeds, error, generate, reset }
}
