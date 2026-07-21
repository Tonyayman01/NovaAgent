import { agentActionSchema, type AgentAction } from '@ritual-action/shared'

export type RitualClientConfig = {
  rpcUrl: string
  llmEndpoint?: string
  llmApiKey?: string
  llmModel?: string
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

  async parseIntent(message: string, conversation: unknown[] = []): Promise<RitualIntentResult> {
    if (!this.config.llmEndpoint) {
      throw new Error('RITUAL_LLM_ENDPOINT is not configured. Set it to the Ritual LLM/precompile bridge endpoint.')
    }

    const response = await fetch(this.config.llmEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.config.llmApiKey ? { Authorization: `Bearer ${this.config.llmApiKey}` } : {}),
      },
      body: JSON.stringify({
        model: this.config.llmModel ?? 'ritual-llm',
        message,
        conversation,
        rpcUrl: this.config.rpcUrl,
        llmPrecompileAddress: this.config.llmPrecompileAddress,
        callbackContract: this.config.callbackContract,
      }),
    })

    if (!response.ok) {
      throw new Error(`Ritual LLM endpoint failed with ${response.status}.`)
    }

    const data = await response.json()
    const candidate = data?.action ?? data?.intent ?? data
    const parsed = agentActionSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new Error('Ritual LLM output failed deterministic schema validation.')
    }

    return {
      action: parsed.data,
      poweredByRitual: true,
      jobId: typeof data?.jobId === 'string' && data.jobId.startsWith('0x') ? data.jobId : undefined,
    }
  }
}

export class RitualHTTPQuoteAdapter {
  constructor(private readonly config: RitualClientConfig) {}

  async requestApprovedExternalData() {
    void this.config
    throw new Error('Ritual HTTP live integration TODO: call approved-domain HTTP precompile, decode response, and validate data deterministically.')
  }
}
