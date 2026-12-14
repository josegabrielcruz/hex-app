import { streamObject } from 'ai'
import { openai } from '@ai-sdk/openai'
import { DesignSystemSchema } from '@/lib/ai/schema'
import { SYSTEM_PROMPT } from '@/lib/ai/prompt'

const MAX_BRIEF_LENGTH = 500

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

  const result = streamObject({
    model:  openai('gpt-4o-mini'),
    schema: DesignSystemSchema,
    system: SYSTEM_PROMPT,
    prompt: brief,
  })

  return result.toTextStreamResponse()
}
