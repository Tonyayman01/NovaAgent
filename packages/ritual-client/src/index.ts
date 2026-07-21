import type { AgentAction } from '@ritual-action/shared'

export type RitualClientConfig = {
  rpcUrl: string
  llmPrecompileAddress?: `0x${string}`
  httpPrecompileAddress?: `0x${string}`
  callbackContract?: `0x${string}`
}

export type RitualIntentResult = {
  action: AgentAction
  poweredByRitual: boolean
  jobId?: `0x${string}`
}

export class RitualLLMIntentAdapter {
  constructor(private readonly config: RitualClientConfig) {}

  async parseIntent(): Promise<RitualIntentResult> {
    void this.config
    throw new Error('Ritual LLM live integration TODO: encode prompt for the LLM precompile, submit job, and verify authorized callback before returning parsed intent.')
  }
}

export class RitualHTTPQuoteAdapter {
  constructor(private readonly config: RitualClientConfig) {}

  async requestApprovedExternalData() {
    void this.config
    throw new Error('Ritual HTTP live integration TODO: call approved-domain HTTP precompile, decode response, and validate data deterministically.')
  }
}
