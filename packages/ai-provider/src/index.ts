import type { RitualAction } from '@ritual-action/shared'

export interface RitualAIProvider {
  parseIntent(command: string, conversationContext?: string[]): Promise<RitualAction>
  getActionExplanation(action: RitualAction): Promise<string>
  requestQuoteData(action: RitualAction): Promise<{ output: string; gasUsd: string; route: string }>
}

export { createOpenRouterProvider } from './openrouter'
export { createRitualProvider } from './ritual'
