import { z } from 'zod'

export const actionTypes = [
  'GET_PRICE',
  'SWAP_PREVIEW',
  'TOKEN_TRANSFER',
  'SCHEDULE_PRICE_CHECK',
  'VIEW_HISTORY',
  'UNKNOWN',
] as const

export const actionSchema = z.object({
  action: z.enum(actionTypes),
  amount: z.string().nullable(),
  amountUnit: z.enum(['token', 'usd']).nullable(),
  tokenIn: z.string().nullable(),
  tokenOut: z.string().nullable(),
  recipient: z.string().nullable(),
  network: z.string().nullable(),
  condition: z.object({
    asset: z.string().nullable(),
    operator: z.enum(['below', 'above']).nullable(),
    value: z.string().nullable(),
  }),
  schedule: z.object({
    type: z.enum(['once', 'recurring']).nullable(),
    datetime: z.string().nullable(),
    intervalMinutes: z.number().nullable(),
  }),
  requiresTransaction: z.boolean(),
  requiresApproval: z.boolean(),
  clarificationQuestion: z.string().nullable(),
})

export type RitualAction = z.infer<typeof actionSchema>

export type ActionStatus =
  | 'draft'
  | 'needs_clarification'
  | 'ready'
  | 'awaiting_wallet'
  | 'submitted'
  | 'confirmed'
  | 'failed'

export const emptyAction: RitualAction = {
  action: 'UNKNOWN',
  amount: null,
  amountUnit: null,
  tokenIn: null,
  tokenOut: null,
  recipient: null,
  network: null,
  condition: { asset: null, operator: null, value: null },
  schedule: { type: null, datetime: null, intervalMinutes: null },
  requiresTransaction: false,
  requiresApproval: true,
  clarificationQuestion: null,
}
