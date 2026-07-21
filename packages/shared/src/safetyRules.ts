import { actionSchema, type RitualAction } from './actionSchema'
import { approvedNetworks } from './chainConfig'
import { tokenAllowlist } from './tokenAllowlist'

const maxUsdPreview = 100
const maxSlippagePercent = 1

export function validateAction(input: unknown) {
  const parsed = actionSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false as const, action: null, warnings: ['Malformed AI output.'] }
  }

  const warnings: string[] = []
  const action = parsed.data

  if (action.network && !approvedNetworks.includes(action.network as never)) {
    warnings.push(`Unsupported network: ${action.network}.`)
  }

  for (const symbol of [action.tokenIn, action.tokenOut, action.condition.asset]) {
    if (symbol && !(symbol.toUpperCase() in tokenAllowlist)) {
      warnings.push(`Unsupported token: ${symbol}.`)
    }
  }

  if (action.action === 'TOKEN_TRANSFER' && !/^0x[a-fA-F0-9]{40}$/.test(action.recipient ?? '')) {
    warnings.push('Recipient must be a valid EVM address.')
  }

  const amount = Number(action.amount ?? 0)
  if (action.amountUnit === 'usd' && amount > maxUsdPreview) {
    warnings.push(`Amount is above the demo preview limit of $${maxUsdPreview}.`)
  }

  if (action.action === 'SWAP_PREVIEW') {
    warnings.push(`Slippage is capped at ${maxSlippagePercent}% in demo mode.`)
  }

  return { ok: warnings.length === 0, action, warnings }
}

export function requiresClarification(action: RitualAction) {
  if (action.clarificationQuestion) return action.clarificationQuestion
  if (action.action === 'SWAP_PREVIEW' && !action.tokenIn) return 'Which token should I swap from: USDC or USDT?'
  if (action.action === 'TOKEN_TRANSFER' && !action.recipient) return 'What recipient address should receive the tokens?'
  return null
}
