'use client'

import { useState, useCallback, useRef } from 'react'
import { parseDesignSystem, extractPartialSeeds } from '@/lib/ai/parseResponse'
import type { DesignSystem } from '@/lib/ai/schema'
import type { MultiSeeds } from '@/types'

export type GenerateStatus = 'idle' | 'loading' | 'streaming' | 'done' | 'error'

export interface ConversationTurn {
  id: string
  brief: string
  system: DesignSystem
  timestamp: number
}

export interface UseConversationReturn {
  turns: ConversationTurn[]
  currentSystem: DesignSystem | null
  status: GenerateStatus
  partialSeeds: Partial<MultiSeeds>
  error: string | null
  send: (brief: string) => void
  clear: () => void
}

function looksOffTopic(brief: string): boolean {
  const lower = brief.toLowerCase().trim()
  return (
    /^(what|who|where|when|why|how|can you|please|could you|tell me|explain|write|list|give me|help)/.test(lower) ||
    lower.endsWith('?')
  )
}

// Build a compact history array for the API — assistant content is commentary only
function buildHistory(turns: ConversationTurn[]) {
  return turns.flatMap(turn => [
    { role: 'user'      as const, content: turn.brief },
    { role: 'assistant' as const, content: turn.system.commentary },
  ])
}

export function useConversation(): UseConversationReturn {
  const [turns, setTurns]               = useState<ConversationTurn[]>([])
  const [status, setStatus]             = useState<GenerateStatus>('idle')
  const [partialSeeds, setPartialSeeds] = useState<Partial<MultiSeeds>>({})
  const [error, setError]               = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const turnsRef = useRef<ConversationTurn[]>([])  // stable ref for inside closures

  const clear = useCallback(() => {
    abortRef.current?.abort()
    setTurns([])
    turnsRef.current = []
    setStatus('idle')
    setPartialSeeds({})
    setError(null)
  }, [])

  const send = useCallback(async (brief: string) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setStatus('loading')
    setPartialSeeds({})
    setError(null)

    // Skip guard on follow-ups — the AI's CONVERSATION RULES handle questions in context
    if (turnsRef.current.length === 0 && looksOffTopic(brief)) {
      setError('Enter a brand description to explore a design system direction.')
      setStatus('error')
      return
    }

    try {
      const response = await fetch('/api/suggest', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          brief,
          history: buildHistory(turnsRef.current),
        }),
        signal: controller.signal,
      })

      if (!response.ok) throw new Error(`Request failed (${response.status})`)
      if (!response.body) throw new Error('No response body received')

      setStatus('streaming')

      const reader      = response.body.getReader()
      const decoder     = new TextDecoder()
      let accumulated   = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        accumulated += decoder.decode(value, { stream: true })

        const seeds = extractPartialSeeds(accumulated)
        if (Object.keys(seeds).length > 0) setPartialSeeds(seeds)
      }

      const system = parseDesignSystem(accumulated)
      const turn: ConversationTurn = {
        id:        `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        brief,
        system,
        timestamp: Date.now(),
      }

      turnsRef.current = [...turnsRef.current, turn]
      setTurns(turnsRef.current)
      setStatus('done')
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Unknown error')
      setStatus('error')
    }
  }, [])

  return {
    turns,
    currentSystem: turns.length > 0 ? turns[turns.length - 1].system : null,
    status,
    partialSeeds,
    error,
    send,
    clear,
  }
}
