import { streamObject } from 'ai'
import { openai } from '@ai-sdk/openai'
import { DesignSystemSchema } from '@/lib/ai/schema'
import { SYSTEM_PROMPT } from '@/lib/ai/prompt'

const MAX_BRIEF_LENGTH  = 500
const MAX_HISTORY_TURNS = 10  // sliding window to cap token spend

interface HistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function POST(req: Request): Promise<Response> {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid JSON body', { status: 400 })
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('brief' in body) ||
    typeof (body as Record<string, unknown>).brief !== 'string'
  ) {
    return new Response('Missing or invalid "brief" field', { status: 400 })
  }

  const brief = ((body as Record<string, unknown>).brief as string)
    .trim()
    .slice(0, MAX_BRIEF_LENGTH)

  if (brief.length === 0) {
    return new Response('Brief cannot be empty', { status: 400 })
  }

  // Parse optional conversation history (prior user+assistant turns)
  const rawHistory = (body as Record<string, unknown>).history
  const history: HistoryMessage[] = Array.isArray(rawHistory)
    ? (rawHistory as unknown[])
        .filter((m): m is HistoryMessage =>
          typeof m === 'object' && m !== null &&
          (m as HistoryMessage).role === 'user' || (m as HistoryMessage).role === 'assistant' &&
          typeof (m as HistoryMessage).content === 'string'
        )
        .slice(-MAX_HISTORY_TURNS * 2)  // keep last N exchanges
    : []

  const result = streamObject({
    model:  openai('gpt-4o-mini'),
    schema: DesignSystemSchema,
    system: SYSTEM_PROMPT,
    messages: [
      ...history,
      { role: 'user' as const, content: brief },
    ],
  })

  return result.toTextStreamResponse()
}
