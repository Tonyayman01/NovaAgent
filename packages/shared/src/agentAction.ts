import { z } from 'zod'

export const agentActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('SWAP'),
    amount: z.string().min(1),
    tokenIn: z.string().min(1),
    tokenOut: z.string().min(1),
    network: z.string().optional(),
  }),
  z.object({
    type: z.literal('TRANSFER'),
    amount: z.string().min(1),
    token: z.string().min(1),
    recipient: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
    network: z.string().optional(),
  }),
  z.object({
    type: z.literal('GET_PRICE'),
    token: z.string().min(1),
  }),
  z.object({
    type: z.literal('VIEW_HISTORY'),
  }),
  z.object({
    type: z.literal('CHAT'),
    response: z.string().min(1),
  }),
  z.object({
    type: z.literal('UNKNOWN'),
    clarificationQuestion: z.string().min(1),
  }),
])

export type AgentAction = z.infer<typeof agentActionSchema>

export function normalizeAgentAction(input: unknown) {
  return agentActionSchema.safeParse(input)
}
