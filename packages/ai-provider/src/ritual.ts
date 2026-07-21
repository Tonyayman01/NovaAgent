import type { RitualAIProvider } from './index'

export function createRitualProvider(): RitualAIProvider {
  return {
    async parseIntent() {
      throw new Error('Ritual LLM adapter must be called through apps/web POST /api/parse-intent so runtime config stays server-side.')
    },
    async getActionExplanation(action) {
      return `Ritual adapter prepared a ${action.type} action.`
    },
    async requestQuoteData() {
      return { output: 'Demo Ritual quote', gasUsd: '$0.47', route: 'Ritual HTTP precompile adapter placeholder' }
    },
  }
}
