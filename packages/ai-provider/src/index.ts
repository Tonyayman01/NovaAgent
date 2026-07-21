import type { AgentAction } from '@ritual-action/shared'

export interface RitualAIProvider {
  parseIntent(command: string, conversationContext?: string[]): Promise<AgentAction>
  getActionExplanation(action: AgentAction): Promise<string>
  requestQuoteData(action: AgentAction): Promise<{ output: string; gasUsd: string; route: string }>
}

export { createOpenRouterProvider } from './openrouter'
export { createRitualProvider } from './ritual'
