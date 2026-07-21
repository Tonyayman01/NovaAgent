export const QUICK_ACTIONS = [
  {
    id: 'swap',
    label: 'Swap',
    message: 'I want to make a swap',
  },
  {
    id: 'check-price',
    label: 'Check price',
    message: 'I want to check a token price',
  },
  {
    id: 'send',
    label: 'Send',
    message: 'I want to send tokens',
  },
  {
    id: 'history',
    label: 'View history',
    action: 'OPEN_HISTORY',
  },
] as const

export type QuickAction = (typeof QUICK_ACTIONS)[number]
