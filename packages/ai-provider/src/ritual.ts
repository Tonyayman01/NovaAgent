import type { RitualAIProvider } from './index'

export function createRitualProvider(): RitualAIProvider {
  return {
    async parseIntent() {
      throw new Error('Ritual LLM precompile adapter placeholder. Wire ABI, callbacks, and fees in Phase 4.')
    },
    async getActionExplanation(action) {
      return `Ritual adapter prepared for ${action.action}.`
    },
    async requestQuoteData() {
      return { output: 'Demo Ritual quote', gasUsd: '$0.47', route: 'Ritual HTTP precompile adapter placeholder' }
    },
  }
}
