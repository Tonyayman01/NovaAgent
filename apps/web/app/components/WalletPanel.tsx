'use client'

import { useState } from 'react'

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
    }
  }
}

export function WalletPanel() {
  const [address, setAddress] = useState('0x7aB99E0000000000000000000000000000033F2c')
  const [status, setStatus] = useState('Demo wallet connected')

  async function connect() {
    try {
      const accounts = (await window.ethereum?.request({ method: 'eth_requestAccounts' })) as string[] | undefined
      if (accounts?.[0]) {
        setAddress(accounts[0])
        setStatus('Wallet connected')
      }
    } catch {
      setStatus('Wallet connection unavailable, using demo address')
    }
  }

  return (
    <div className="status-panel">
      <h3>Wallet</h3>
      <p>{status}</p>
      <div className="setting-row"><strong>Address</strong><span>{address}</span></div>
      <div className="setting-row"><strong>Network</strong><span>Ritual Testnet</span></div>
      <button className="pill-button primary" onClick={connect}>Connect Wallet</button>
    </div>
  )
}
