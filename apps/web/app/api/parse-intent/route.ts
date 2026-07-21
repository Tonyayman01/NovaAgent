import { NextRequest, NextResponse } from 'next/server'
import { RitualLLMIntentAdapter } from '@ritual-action/ritual-client'
import { agentActionSchema, tokenAllowlist } from '@ritual-action/shared'

const allowedTokens = Object.keys(tokenAllowlist).join(', ')
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders })
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const message = typeof body?.message === 'string' ? body.message.slice(0, 500) : ''
  const conversation = Array.isArray(body?.conversation) ? body.conversation.slice(-12) : []

  if (!message.trim()) {
    return NextResponse.json({ error: 'Message is required.' }, { status: 400, headers: corsHeaders })
  }

  if (process.env.AI_PROVIDER === 'ritual') {
    try {
      const adapter = new RitualLLMIntentAdapter({
        rpcUrl: process.env.RITUAL_RPC_URL ?? 'https://rpc.ritualfoundation.org',
        llmEndpoint: process.env.RITUAL_LLM_ENDPOINT,
        llmApiKey: process.env.RITUAL_LLM_API_KEY,
        llmModel: process.env.RITUAL_LLM_MODEL,
        llmPrecompileAddress: process.env.RITUAL_LLM_PRECOMPILE_ADDRESS as `0x${string}` | undefined,
        callbackContract: process.env.RITUAL_CALLBACK_CONTRACT as `0x${string}` | undefined,
      })
      const result = await adapter.parseIntent(message, conversation)
      return NextResponse.json({ action: result.action, provider: 'ritual', jobId: result.jobId }, { headers: corsHeaders })
    } catch (error) {
      if (!process.env.OPENROUTER_API_KEY) {
        return NextResponse.json({ error: error instanceof Error ? error.message : 'Ritual LLM failed.' }, { status: 503, headers: corsHeaders })
      }
      const fallback = await parseWithOpenRouter(message, conversation)
      return NextResponse.json({ ...fallback, provider: 'openrouter', fallbackFrom: 'ritual' }, { headers: corsHeaders })
    }
  }

  if (process.env.AI_PROVIDER !== 'openrouter') {
    return NextResponse.json({ error: 'AI_PROVIDER must be openrouter or ritual on this server.' }, { status: 503, headers: corsHeaders })
  }

  try {
    const parsed = await parseWithOpenRouter(message, conversation)
    return NextResponse.json(parsed, { headers: corsHeaders })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'OpenRouter failed.' }, { status: 502, headers: corsHeaders })
  }
}

async function parseWithOpenRouter(message: string, conversation: unknown[]) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured server-side.')
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost:3000',
      'X-Title': 'NovaAgent Dev Parser',
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL ?? 'openai/gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: [
            'You parse Web3 user intent into strict JSON only.',
            'Allowed action types: SWAP, TRANSFER, GET_PRICE, VIEW_HISTORY, UNKNOWN.',
            `Allowed tokens only: ${allowedTokens}. Never invent token addresses.`,
            'Use WBTC for wrapped bitcoin. If user asks native BTC, return UNKNOWN with a WBTC clarification.',
            'If amount, token, tokenOut, or recipient is missing, return UNKNOWN with one concise clarificationQuestion.',
            'Default network for EVM actions is ritual-testnet.',
          ].join('\n'),
        },
        { role: 'user', content: JSON.stringify({ message, conversation }) },
      ],
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenRouter failed with ${response.status}.`)
  }

  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new Error('OpenRouter returned malformed JSON.')
  }

  const normalizedInput = normalizeProviderOutput(parsed, message)
  const normalized = agentActionSchema.safeParse(normalizedInput)
  if (!normalized.success) {
    throw new Error('OpenRouter output failed validation.')
  }

  return { action: normalized.data, provider: 'openrouter' }
}

function normalizeProviderOutput(value: unknown, message: string) {
  if (!value || typeof value !== 'object') return value
  const record = value as Record<string, unknown>
  const candidate = record.intent && typeof record.intent === 'object' ? record.intent : record.action && typeof record.action === 'object' ? record.action : record
  if (!candidate || typeof candidate !== 'object') return value
  const action = candidate as Record<string, unknown>
  const type = typeof action.type === 'string' ? action.type : typeof action.action === 'string' ? action.action : undefined
  if (!type) return action
  const mapped: Record<string, unknown> = { ...action, type: type.toUpperCase() }
  delete mapped.action
  if (mapped.type === 'SWAP_PREVIEW') mapped.type = 'SWAP'
  if (mapped.type === 'TOKEN_TRANSFER') mapped.type = 'TRANSFER'
  if (mapped.type === 'SWAP') {
    mapped.tokenIn = mapped.tokenIn ?? mapped.fromToken ?? mapped.token_in ?? mapped.from ?? mapped.inputToken
    mapped.tokenOut = mapped.tokenOut ?? mapped.toToken ?? mapped.token_out ?? mapped.to ?? mapped.outputToken
    const route = message.match(/\b([a-zA-Z]{2,5})\b\s+to\s+\b([a-zA-Z]{2,5})\b/i)
    mapped.tokenIn = mapped.tokenIn ?? route?.[1]
    mapped.tokenOut = mapped.tokenOut ?? route?.[2]
  }
  if (typeof mapped.amount === 'number') mapped.amount = String(mapped.amount)
  if (mapped.type === 'GET_PRICE') mapped.token = mapped.token ?? mapped.tokenOut ?? mapped.asset
  if (mapped.type === 'TRANSFER') mapped.token = mapped.token ?? mapped.tokenIn
  if (mapped.type === 'UNKNOWN') mapped.clarificationQuestion = mapped.clarificationQuestion ?? mapped.question ?? 'Could you clarify the action you want?'
  return mapped
}
