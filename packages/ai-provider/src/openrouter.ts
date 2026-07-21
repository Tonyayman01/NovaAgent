import type { RitualAIProvider } from './index'

export function createOpenRouterProvider(): RitualAIProvider {
  return {
    async parseIntent() {
      throw new Error('OpenRouter parsing must be called through apps/web POST /api/parse-intent so keys stay server-side.')
    },
    async getActionExplanation(action) {
      return `Prepared ${action.action} with deterministic validation.`
    },
    async requestQuoteData() {
      return { output: 'Demo quote unavailable', gasUsd: '$0.00', route: 'OpenRouter fallback' }
    },
  }
}
