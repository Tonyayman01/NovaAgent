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
    address: '0x97d49eCCa8993daFE128f51BB77c169E0A0d339a',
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
    address: '0xD3f80F80065E1284cB102675ae8d0D889F6C886E',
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
