import type { ActivityRecord } from '@ritual-action/shared'

export const demoActivities: ActivityRecord[] = [
  {
    id: 'act-001',
    walletAddress: '0x7aB99E0000000000000000000000000000033F2c',
    source: 'extension',
    category: 'CHAT',
    originalMessage: 'Can you explain gas before I swap?',
    responseSummary: 'The agent explained gas, network fees, and wallet confirmation.',
    status: 'ANSWERED',
    network: 'Ritual Testnet',
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: 'act-002',
    walletAddress: '0x7aB99E0000000000000000000000000000033F2c',
    source: 'extension',
    category: 'SWAP',
    originalMessage: 'I want to make a swap.',
    responseSummary: 'The agent asked which token to swap from and prepared a demo route after clarification.',
    status: 'AWAITING_APPROVAL',
    network: 'Ritual Testnet',
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
  },
  {
    id: 'act-003',
    walletAddress: '0x7aB99E0000000000000000000000000000033F2c',
    source: 'extension',
    category: 'PRICE_CHECK',
    originalMessage: 'I want to check a token price',
    responseSummary: 'The agent asked which token price to check and explained that price checks are not signed transactions.',
    status: 'COMPLETED',
    network: 'Ritual Testnet',
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 51).toISOString(),
  },
  {
    id: 'act-004',
    walletAddress: '0x7aB99E0000000000000000000000000000033F2c',
    source: 'extension',
    category: 'SCHEDULED_ACTION',
    originalMessage: 'Alert me when a token falls below my target',
    responseSummary: 'The agent prepared a scheduled condition and marked final execution as wallet-gated.',
    status: 'PREPARED',
    network: 'Ritual Testnet',
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 96).toISOString(),
  },
]

const records = new Map<string, ActivityRecord>(demoActivities.map((item) => [item.id, item]))

export function listActivities() {
  return Array.from(records.values()).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export function getActivity(id: string) {
  return records.get(id)
}

export function upsertActivity(record: ActivityRecord) {
  records.set(record.id, record)
  return record
}

export function patchActivity(id: string, patch: Partial<ActivityRecord>) {
  const existing = records.get(id)
  if (!existing) return null
  const next = { ...existing, ...patch, id }
  records.set(id, next)
  return next
}
