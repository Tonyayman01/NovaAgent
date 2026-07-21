export type TokenConfig = {
  symbol: string
  name: string
  address: `0x${string}`
  decimals: number
  chainId: number
  logo?: string
}

export const tokenAllowlist = {
  RIT: {
    symbol: 'RIT',
    name: 'Demo Ritual',
    decimals: 18,
    chainId: 1979,
    address: '0x3333333333333333333333333333333333333333',
  },
  ETH: {
    symbol: 'ETH',
    name: 'Demo ETH',
    decimals: 18,
    chainId: 1979,
    address: '0x0000000000000000000000000000000000000000',
  },
  USDC: {
    symbol: 'USDC',
    name: 'Demo USDC',
    decimals: 6,
    chainId: 1979,
    address: '0x1111111111111111111111111111111111111111',
  },
  WBTC: {
    symbol: 'WBTC',
    name: 'Demo Wrapped Bitcoin',
    decimals: 8,
    chainId: 1979,
    address: '0x2222222222222222222222222222222222222222',
  },
} as const satisfies Record<string, TokenConfig>

export type TokenSymbol = keyof typeof tokenAllowlist
