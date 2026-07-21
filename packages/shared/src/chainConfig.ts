export const ritualTestnet = {
  id: 1979,
  name: 'Ritual Testnet',
  nativeCurrency: { name: 'RITUAL', symbol: 'RITUAL', decimals: 18 },
  rpcUrl: 'https://rpc.ritualfoundation.org',
  explorerUrl: 'https://explorer.ritualfoundation.org',
}

export const approvedNetworks = ['ritual-testnet'] as const

export const novaSwapRouter = {
  chainId: 1979,
  address: '0xd60AF387d2834029419ADb75C826309Ea4153a8A',
  supportedPairs: [['RIT', 'USDC']] as const,
}
