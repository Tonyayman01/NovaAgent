export type ActivityRecord = {
  id: string
  walletAddress?: string
  source: 'extension'
  category: 'CHAT' | 'SWAP' | 'TRANSFER' | 'PRICE_CHECK' | 'SCHEDULED_ACTION'
  originalMessage: string
  responseSummary?: string
  status: 'ANSWERED' | 'PREPARED' | 'AWAITING_APPROVAL' | 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  network?: string
  transactionHash?: string
  isDemo: boolean
  createdAt: string
}
