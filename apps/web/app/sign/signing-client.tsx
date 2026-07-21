'use client'

import { useEffect, useMemo, useState } from 'react'
import { encodeFunctionData, parseAbi } from 'viem'

type SigningPayload = {
  registryAddress: `0x${string}`
  actionId: string
  actionType: string
  metadata: string
  data: `0x${string}`
  extensionId?: string
  transactions?: Array<{ label: string; to: `0x${string}`; data: `0x${string}`; value?: `0x${string}` }>
  swapExecution?: {
    tokenIn: `0x${string}`
    tokenOut: `0x${string}`
    amountIn: `0x${string}`
    minAmountOut: `0x${string}`
    routerAddress: `0x${string}`
    tokenInSymbol: string
    tokenOutSymbol: string
  }
}

type EthereumProvider = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>
}

declare global {
  interface Window {
    ethereum?: EthereumProvider
    chrome?: { runtime?: { sendMessage?: (extensionId: string, message: unknown, callback?: (response: unknown) => void) => void } }
  }
}

const ritualChain = {
  chainId: '0x7bb',
  chainName: 'Ritual Testnet',
  nativeCurrency: { name: 'RITUAL', symbol: 'RITUAL', decimals: 18 },
  rpcUrls: ['https://rpc.ritualfoundation.org'],
  blockExplorerUrls: ['https://explorer.ritualfoundation.org'],
}
const erc20Abi = parseAbi(['function approve(address spender,uint256 amount)'])
const routerAbi = parseAbi(['function swap(address tokenIn,address tokenOut,uint256 amountIn,uint256 minAmountOut,address recipient)'])

export default function SigningClient() {
  const [payload, setPayload] = useState<SigningPayload | null>(null)
  const [wallet, setWallet] = useState('')
  const [status, setStatus] = useState('Review the action before signing.')
  const [txHash, setTxHash] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    try {
      const raw = decodeURIComponent(window.location.hash.slice(1))
      setPayload(JSON.parse(raw) as SigningPayload)
    } catch {
      setError('Missing or invalid signing payload.')
    }
  }, [])

  const metadata = useMemo(() => {
    if (!payload) return null
    try {
      return JSON.parse(payload.metadata) as { quote?: Record<string, string>; simulation?: { balanceDiff?: string[]; approvalDiff?: string[]; recipientDiff?: string[]; signingBoundary?: string } }
    } catch {
      return null
    }
  }, [payload])

  async function connectWallet() {
    if (!window.ethereum) {
      setError('No browser wallet found. Open this page in Chrome with MetaMask enabled.')
      return ''
    }
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' }) as string[]
    const account = accounts[0] ?? ''
    setWallet(account)
    return account
  }

  async function ensureRitualNetwork() {
    if (!window.ethereum) throw new Error('No browser wallet found.')
    const chainId = await window.ethereum.request({ method: 'eth_chainId' })
    if (chainId === ritualChain.chainId) return
    try {
      await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: ritualChain.chainId }] })
    } catch {
      await window.ethereum.request({ method: 'wallet_addEthereumChain', params: [ritualChain] })
    }
  }

  async function signTransaction() {
    if (!payload) return
    try {
      setError('')
      setStatus('Preparing Ritual testnet transaction...')
      const account = wallet || await connectWallet()
      if (!account) throw new Error('No wallet account selected.')
      await ensureRitualNetwork()
      const hashes: string[] = []
      const transactions = payload.swapExecution ? buildSwapTransactions(payload.swapExecution, account as `0x${string}`) : payload.transactions ?? []
      for (const tx of transactions) {
        setStatus(`Waiting for wallet confirmation: ${tx.label}`)
        const hash = await window.ethereum?.request({
          method: 'eth_sendTransaction',
          params: [{ from: account, to: tx.to, data: tx.data, value: tx.value ?? '0x0' }],
        }) as string
        hashes.push(hash)
      }
      setStatus('Waiting for wallet confirmation: record action')
      const hash = await window.ethereum?.request({
        method: 'eth_sendTransaction',
        params: [{ from: account, to: payload.registryAddress, data: payload.data, value: '0x0' }],
      }) as string
      setTxHash(hash)
      setStatus(transactions.length ? 'Swap executed and recorded on Ritual testnet.' : 'Recorded on Ritual testnet.')
      notifyExtension(payload, hash, hashes)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Wallet rejected or transaction failed.')
      setStatus('Signing stopped.')
    }
  }

  return (
    <main className="signing-page">
      <section className="signing-panel">
        <div className="signing-eyebrow">NovaAgent · Built for Ritual</div>
        <h1>Review Wallet Confirmation</h1>
        <p className="signing-copy">This page is the wallet boundary. Confirm only if the simulation matches your intent.</p>
        {payload && (
          <div className="signing-card">
            <dl>
              <div><dt>Action</dt><dd>{payload.actionType}</dd></div>
              <div><dt>Registry</dt><dd>{payload.registryAddress}</dd></div>
              <div><dt>Action ID</dt><dd>{payload.actionId}</dd></div>
              <div><dt>Wallet</dt><dd>{wallet || 'Not connected'}</dd></div>
            </dl>
            {(payload.transactions?.length || payload.swapExecution) && (
              <div className="signing-simulation">
                <SigningRows title="Wallet confirmations" rows={[...confirmationLabels(payload), 'Record action in RitualActionRegistry']} />
              </div>
            )}
            {metadata?.simulation && (
              <div className="signing-simulation">
                <SigningRows title="Balance diff" rows={metadata.simulation.balanceDiff ?? []} />
                <SigningRows title="Approval diff" rows={metadata.simulation.approvalDiff ?? []} />
                <SigningRows title="Recipient diff" rows={metadata.simulation.recipientDiff ?? []} />
                <p>{metadata.simulation.signingBoundary}</p>
              </div>
            )}
          </div>
        )}
        <div className="signing-actions">
          <button onClick={connectWallet}>Connect Wallet</button>
          <button className="primary" onClick={signTransaction} disabled={!payload}>Sign And Record</button>
        </div>
        <p className="signing-status">{status}</p>
        {txHash && <a className="signing-link" href={`https://explorer.ritualfoundation.org/tx/${txHash}`} target="_blank" rel="noreferrer">Open Ritual transaction</a>}
        {error && <p className="signing-error">{error}</p>}
      </section>
    </main>
  )
}

function buildSwapTransactions(swap: NonNullable<SigningPayload['swapExecution']>, recipient: `0x${string}`) {
  const amountIn = BigInt(swap.amountIn)
  const minAmountOut = BigInt(swap.minAmountOut)
  return [
    {
      label: `Approve ${swap.tokenInSymbol}`,
      to: swap.tokenIn,
      data: encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [swap.routerAddress, amountIn] }),
      value: '0x0' as `0x${string}`,
    },
    {
      label: `Swap ${swap.tokenInSymbol} to ${swap.tokenOutSymbol}`,
      to: swap.routerAddress,
      data: encodeFunctionData({ abi: routerAbi, functionName: 'swap', args: [swap.tokenIn, swap.tokenOut, amountIn, minAmountOut, recipient] }),
      value: '0x0' as `0x${string}`,
    },
  ]
}

function confirmationLabels(payload: SigningPayload) {
  if (payload.swapExecution) return [`Approve ${payload.swapExecution.tokenInSymbol}`, `Swap ${payload.swapExecution.tokenInSymbol} to ${payload.swapExecution.tokenOutSymbol}`]
  return payload.transactions?.map((tx) => tx.label) ?? []
}

function notifyExtension(payload: SigningPayload, txHash: string, executionHashes: string[]) {
  if (!payload.extensionId || !window.chrome?.runtime?.sendMessage) return
  let action = payload.actionType
  try {
    const metadata = JSON.parse(payload.metadata) as { quote?: { amount?: string; tokenIn?: string; tokenOut?: string } }
    if (metadata.quote?.amount && metadata.quote?.tokenIn && metadata.quote?.tokenOut) {
      action = `${metadata.quote.amount} ${metadata.quote.tokenIn} to ${metadata.quote.tokenOut}`
    }
  } catch {
    // Keep the action type label if metadata cannot be parsed.
  }
  window.chrome.runtime.sendMessage(payload.extensionId, {
    type: 'NOVA_AGENT_RITUAL_RECORDED',
    txHash,
    executionTxHash: executionHashes.at(-1),
    actionId: payload.actionId,
    actionType: payload.actionType,
    action,
  })
}

function SigningRows({ title, rows }: { title: string; rows: string[] }) {
  return <section><h2>{title}</h2>{rows.map((row) => <p key={row}>{row}</p>)}</section>
}
