import { describe, expect, it } from 'vitest'
import { emptyAction } from '../src/actionSchema'
import { requiresClarification, validateAction } from '../src/safetyRules'

describe('safety rules', () => {
  it('rejects malformed AI output', () => {
    expect(validateAction({ action: 'SWAP' }).ok).toBe(false)
  })

  it('flags unsupported tokens', () => {
    const result = validateAction({ ...emptyAction, action: 'GET_PRICE', tokenOut: 'DOGE', network: 'ritual-testnet' })
    expect(result.warnings.join(' ')).toContain('Unsupported token')
  })

  it('asks a concise clarification for incomplete swaps', () => {
    expect(requiresClarification({ ...emptyAction, action: 'SWAP_PREVIEW', amount: '10', tokenOut: 'ETH' })).toContain('Which token')
  })
})
