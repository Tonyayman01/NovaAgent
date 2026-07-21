import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { CheckCircle2, Clock3, Cog, History, Loader2, MessageSquare, Send, Shield, Wallet, XCircle } from 'lucide-react'
import { agentActionSchema, novaSwapRouter, ritualTestnet, tokenAllowlist, type AgentAction, type TokenSymbol } from '@ritual-action/shared'
import { encodeFunctionData, parseAbi, parseUnits } from 'viem'
import { QUICK_ACTIONS, type QuickAction } from './constants/quickActions'
import './App.css'

type TransactionState =
  | 'IDLE'
  | 'PARSING'
  | 'NEEDS_CLARIFICATION'
  | 'FETCHING_QUOTE'
  | 'QUOTE_READY'
  | 'APPROVAL_REQUIRED'
  | 'AWAITING_APPROVAL_SIGNATURE'
  | 'READY_TO_SWAP'
  | 'AWAITING_SWAP_SIGNATURE'
  | 'TRANSACTION_PENDING'
  | 'TRANSACTION_CONFIRMED'
  | 'TRANSACTION_FAILED'

type Tab = 'chat' | 'scheduled' | 'history' | 'settings'
type ChatMessage =
  | { id: string; kind: 'text'; role: 'user' | 'assistant'; text: string; time: string }
  | { id: string; kind: 'typing'; text: string; time: string }
  | { id: string; kind: 'clarification'; question: string; options: string[]; time: string }
  | { id: string; kind: 'swap-preview'; quote: SwapQuote; time: string }
  | { id: string; kind: 'simulation'; simulation: TransactionSimulation; time: string }
  | { id: string; kind: 'approval'; state: TransactionState; text: string; time: string }
  | { id: string; kind: 'transaction'; state: TransactionState; text: string; time: string }

type SwapParams = { amount: string; tokenIn: TokenSymbol; tokenOut: TokenSymbol; network: string }
type PendingIntent =
  | { type: 'SWAP'; params: Partial<SwapParams>; step: 'tokenIn' | 'amount' | 'tokenOut' }
  | { type: 'GET_PRICE'; step: 'token' }
  | { type: 'TRANSFER'; params: Partial<{ amount: string; token: TokenSymbol; recipient: string }>; step: 'token' | 'amount' | 'recipient' }
type SwapQuote = SwapParams & {
  label: 'Demo Quote'
  estimatedReceived: string
  exchangeRate: string
  router: string
  gasFee: string
  priceImpact: string
  slippage: string
  expiresAt: string
  walletBalance: string
  warnings: string[]
  approvalRequired: boolean
}
type TransactionSimulation = {
  title: string
  balanceDiff: string[]
  approvalDiff: string[]
  recipientDiff: string[]
  signingBoundary: string
}
type HistoryItem = { action: string; status: string; time: string; label: string }
type StoredRitualRecord = { txHash: string; executionTxHash?: string; actionId: string; actionType: string; action?: string; status: string; time: string }
type SigningTransaction = { label: string; to: `0x${string}`; data: `0x${string}`; value?: `0x${string}` }

interface AIProvider {
  parseIntent(message: string, conversation: ChatMessage[]): Promise<AgentAction>
  explainAction(action: AgentAction): Promise<string>
}

interface SwapProvider {
  getQuote(params: SwapParams): Promise<SwapQuote>
  getApprovalTransaction(params: SwapParams): Promise<object | null>
  getSwapTransaction(params: SwapParams): Promise<object>
}

const tokenSymbols = Object.keys(tokenAllowlist) as TokenSymbol[]
const parseIntentUrl = import.meta.env.VITE_PARSE_INTENT_URL as string | undefined
const registryAddress = import.meta.env.VITE_RITUAL_REGISTRY_ADDRESS as `0x${string}` | undefined
const signingPageUrl = (import.meta.env.VITE_SIGNING_PAGE_URL as string | undefined) ?? 'https://nova-agent-web.vercel.app/sign'
const registryAbi = parseAbi([
  'function recordAction(bytes32 actionId,string actionType,string metadataUri)',
  'function updateActionStatus(bytes32 actionId,uint8 status,string failureReason)',
])
const erc20Abi = parseAbi(['function approve(address spender,uint256 amount)'])
const routerAbi = parseAbi(['function swap(address tokenIn,address tokenOut,uint256 amountIn,uint256 minAmountOut,address recipient)'])

const openRouterAIProvider: AIProvider = {
  async parseIntent(message, conversation) {
    const localAction = parseLocalIntent(message)
    if (localAction.type === 'CHAT') return localAction
    if (parseIntentUrl) {
      try {
        const response = await fetch(parseIntentUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            conversation: conversation.map((item) => ({ kind: item.kind, text: 'text' in item ? item.text : undefined })).slice(-12),
          }),
        })
        if (response.ok) {
          const data = await response.json()
          const parsed = agentActionSchema.safeParse(data.action)
          if (parsed.success) return parsed.data
        }
      } catch {
        // Secure parser server is optional during demo; deterministic local parsing keeps the popup usable.
      }
    }
    return localAction
  },
  async explainAction(action) {
    if (action.type === 'SWAP') return `I understood your request. I'm checking a route for ${action.amount} ${action.tokenIn} to ${action.tokenOut}.`
    if (action.type === 'GET_PRICE') return `I will check the demo ${action.token} price.`
    if (action.type === 'TRANSFER') return `I prepared a transfer preview for ${action.amount} ${action.token}.`
    if (action.type === 'CHAT') return action.response
    return 'I need one more detail before I can continue.'
  },
}

const mockSwapProvider: SwapProvider = {
  async getQuote(params) {
    await delay(450)
    const amount = Number(params.amount)
    const rates: Record<TokenSymbol, number> = { RIT: 0.42, ETH: 3100, USDC: 1, WBTC: 64000 }
    const received = ((amount * rates[params.tokenIn]) / rates[params.tokenOut]).toFixed(params.tokenOut === 'WBTC' ? 8 : 6)
    return {
      ...params,
      label: 'Demo Quote',
      estimatedReceived: `${received} ${params.tokenOut}`,
      exchangeRate: `1 ${params.tokenIn} = ${(rates[params.tokenIn] / rates[params.tokenOut]).toFixed(8)} ${params.tokenOut}`,
      router: 'MockSwapProvider / Ritual ecosystem route',
      gasFee: '~0.0012 RITUAL',
      priceImpact: '0.04%',
      slippage: '0.50%',
      expiresAt: new Date(Date.now() + 60_000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      walletBalance: `25.0000 ${params.tokenIn}`,
      warnings: ['Demo Mode: no real assets will be spent.', 'All token addresses come from the verified registry.'],
      approvalRequired: params.tokenIn !== 'ETH',
    }
  },
  async getApprovalTransaction(params) {
    return params.tokenIn === 'ETH' ? null : { to: tokenAllowlist[params.tokenIn].address, value: '0x0' }
  },
  async getSwapTransaction(params) {
    return { to: '0x4444444444444444444444444444444444444444', value: params.amount }
  },
}

function parseLocalIntent(message: string): AgentAction {
  const lower = message.toLowerCase()
  if (isGreeting(lower)) {
    return { type: 'CHAT', response: "Hi. I'm here. You can ask me a question, or I can help prepare a swap, send, price check, or scheduled action." }
  }
  if (lower.includes('history')) return { type: 'VIEW_HISTORY' }
  if (lower.includes('price')) {
    const token = findToken(message)
    if (!token) return { type: 'UNKNOWN', clarificationQuestion: 'Which token price would you like to check?' }
    return { type: 'GET_PRICE', token }
  }
  if (lower.includes('send')) {
    const amount = message.match(/([0-9]+(?:\.[0-9]+)?)/)?.[1]
    const token = findToken(message)
    const recipient = message.match(/0x[a-fA-F0-9]{40}/)?.[0]
    if (!token) return { type: 'UNKNOWN', clarificationQuestion: 'Which token would you like to send?' }
    if (!amount) return { type: 'UNKNOWN', clarificationQuestion: `How much ${token} would you like to send?` }
    if (!recipient) return { type: 'UNKNOWN', clarificationQuestion: 'What recipient address should receive the tokens?' }
    return { type: 'TRANSFER', amount, token, recipient }
  }
  if (lower.includes('swap')) {
    if (/\bbtc\b/i.test(message) && !/\bwbtc\b/i.test(message)) {
      return { type: 'UNKNOWN', clarificationQuestion: 'Native BTC requires a cross-chain route. For this MVP, would you like to receive WBTC on the supported EVM network?' }
    }
    const amount = message.match(/([0-9]+(?:\.[0-9]+)?)/)?.[1]
    const route = message.match(/\b([a-zA-Z]{2,5})\b\s+to\s+\b([a-zA-Z]{2,5})\b/i)
    const tokenIn = normalizeToken(route?.[1]) ?? findToken(message)
    const tokenOut = normalizeToken(route?.[2])
    if (!tokenIn) return { type: 'UNKNOWN', clarificationQuestion: 'Which token would you like to swap from?' }
    if (!amount) return { type: 'UNKNOWN', clarificationQuestion: `How much ${tokenIn} would you like to swap?` }
    if (!tokenOut) return { type: 'UNKNOWN', clarificationQuestion: 'Which token would you like to receive?' }
    return { type: 'SWAP', amount, tokenIn, tokenOut }
  }
  return { type: 'UNKNOWN', clarificationQuestion: 'Would you like to swap, send, check a price, schedule, or view history?' }
}

function isGreeting(message: string) {
  return /^(hi|hello|hey|salam|slm|slt|salut|yo|hey there|hi there)[!. ]*$/.test(message.trim())
}

function normalizeToken(value?: string) {
  const symbol = value?.toUpperCase()
  return symbol && tokenSymbols.includes(symbol as TokenSymbol) ? (symbol as TokenSymbol) : undefined
}

function findToken(message: string) {
  return tokenSymbols.find((symbol) => new RegExp(`\\b${symbol}\\b`, 'i').test(message))
}

function findAmount(message: string) {
  return message.match(/([0-9]+(?:\.[0-9]+)?)/)?.[1]
}

function inferPendingIntent(question: string): PendingIntent | null {
  if (question.includes('swap from')) return { type: 'SWAP', params: {}, step: 'tokenIn' }
  if (question.includes('token price')) return { type: 'GET_PRICE', step: 'token' }
  if (question.includes('like to send')) return { type: 'TRANSFER', params: {}, step: 'token' }
  return null
}

function validateSwapAction(action: AgentAction): action is Extract<AgentAction, { type: 'SWAP' }> {
  if (action.type !== 'SWAP') return false
  return Boolean(normalizeToken(action.tokenIn) && normalizeToken(action.tokenOut) && (!action.network || action.network === 'ritual-testnet') && Number(action.amount) > 0 && Number(action.amount) <= 100)
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function randomBytes32() {
  return `0x${Array.from(crypto.getRandomValues(new Uint8Array(32))).map((n) => n.toString(16).padStart(2, '0')).join('')}` as `0x${string}`
}

const ritualRegistry = {
  buildSigningUrl(actionType: string, metadata: string, transactions?: SigningTransaction[]) {
    if (!registryAddress) return null
    const actionId = randomBytes32()
    const recordData = encodeFunctionData({ abi: registryAbi, functionName: 'recordAction', args: [actionId, actionType, metadata] })
    const extensionId = chrome?.runtime?.id
    const payload = encodeURIComponent(JSON.stringify({ registryAddress, actionId, actionType, metadata, data: recordData, extensionId, transactions }))
    return `${signingPageUrl}#${payload}`
  },
}

function buildSwapSimulation(quote: SwapQuote): TransactionSimulation {
  const realSwap = isRouterSupportedPair(quote.tokenIn, quote.tokenOut)
  return {
    title: 'Transaction Simulation',
    balanceDiff: [
      `${quote.tokenIn}: -${quote.amount} ${quote.tokenIn}${realSwap ? '' : ' if a real router transaction is enabled'}`,
      `${quote.tokenOut}: +${quote.estimatedReceived} estimated`,
      `Network fee: ${quote.gasFee}`,
    ],
    approvalDiff: [
      quote.approvalRequired ? `${quote.tokenIn}: approve NovaSwapRouter before swap` : `${quote.tokenIn}: no ERC-20 approval needed`,
      realSwap ? 'Signing page will request approval, then swap.' : 'No live router is configured for this pair yet.',
    ],
    recipientDiff: [
      `Ritual registry: ${registryAddress ?? 'not configured'}`,
      realSwap ? `Swap router: ${novaSwapRouter.address}` : 'Swap router: not connected for this pair yet',
      'Recipient: connected wallet',
    ],
    signingBoundary: realSwap ? 'The next wallet confirmations approve and execute this testnet swap through NovaSwapRouter.' : 'The next wallet confirmation only records this reviewed action on Ritual testnet. It does not move swap funds.',
  }
}

function isRouterSupportedPair(tokenIn: TokenSymbol, tokenOut: TokenSymbol) {
  return novaSwapRouter.supportedPairs.some(([a, b]) => (a === tokenIn && b === tokenOut) || (a === tokenOut && b === tokenIn))
}

function buildSwapTransactions(quote: SwapQuote, recipient: `0x${string}`): SigningTransaction[] | undefined {
  if (!isRouterSupportedPair(quote.tokenIn, quote.tokenOut)) return undefined
  const tokenIn = tokenAllowlist[quote.tokenIn]
  const tokenOut = tokenAllowlist[quote.tokenOut]
  const amountIn = parseUnits(quote.amount, tokenIn.decimals)
  const estimatedAmount = quote.estimatedReceived.split(' ')[0] ?? '0'
  const minAmountOut = (parseUnits(estimatedAmount, tokenOut.decimals) * 995n) / 1000n
  const routerAddress = novaSwapRouter.address as `0x${string}`
  return [
    {
      label: `Approve ${quote.tokenIn}`,
      to: tokenIn.address,
      data: encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [routerAddress, amountIn] }),
      value: '0x0',
    },
    {
      label: `Swap ${quote.tokenIn} to ${quote.tokenOut}`,
      to: routerAddress,
      data: encodeFunctionData({ abi: routerAbi, functionName: 'swap', args: [tokenIn.address, tokenOut.address, amountIn, minAmountOut, recipient] }),
      value: '0x0',
    },
  ]
}

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function makeId() {
  return crypto.randomUUID()
}

function App() {
  const [tab, setTab] = useState<Tab>('chat')
  const [wallet, setWallet] = useState('0x7aB99E0000000000000000000000000000033F2c')
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: makeId(), kind: 'text', role: 'assistant', text: "Hi, I'm NovaAgent. Ask me a question or tell me what onchain action you'd like to prepare.", time: timeNow() },
  ])
  const [inputValue, setInputValue] = useState('')
  const [txState, setTxState] = useState<TransactionState>('IDLE')
  const [activeQuote, setActiveQuote] = useState<SwapQuote | null>(null)
  const [pendingSwap, setPendingSwap] = useState<Partial<SwapParams> | null>(null)
  const [pendingIntent, setPendingIntent] = useState<PendingIntent | null>(null)
  const [activeSimulation, setActiveSimulation] = useState<TransactionSimulation | null>(null)
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const aiProvider = useMemo(() => openRouterAIProvider, [])

  useEffect(() => {
    syncRitualRecords()
    chrome?.storage?.onChanged?.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.novaAgentRitualRecords) syncRitualRecords()
    })
  }, [])

  function syncRitualRecords() {
    chrome?.storage?.local?.get({ novaAgentRitualRecords: [] }, (result) => {
      const records = Array.isArray(result.novaAgentRitualRecords) ? result.novaAgentRitualRecords as StoredRitualRecord[] : []
      setHistoryItems((items) => {
        const existing = new Set(items.map((item) => item.label))
        const incoming = records
          .map((record) => ({
            action: record.action ?? record.actionType,
            status: record.status,
            label: record.executionTxHash ? `Swap tx ${record.executionTxHash.slice(0, 10)}...` : `Ritual tx ${record.txHash.slice(0, 10)}...`,
            time: record.time,
          }))
          .filter((item) => !existing.has(item.label))
        return [...incoming, ...items]
      })
    })
  }

  async function connectWallet() {
    try {
      const accounts = (await window.ethereum?.request({ method: 'eth_requestAccounts' })) as string[] | undefined
      setWallet(accounts?.[0] ?? wallet)
      addAssistant('Your wallet is connected.')
    } catch {
      addAssistant('Demo wallet is connected.')
    }
  }

  function addAssistant(text: string) {
    setMessages((items) => [...items, { id: makeId(), kind: 'text', role: 'assistant', text, time: timeNow() }])
  }

  async function submitMessage(text = inputValue) {
    const trimmed = text.trim().slice(0, 240)
    if (!trimmed || isProcessing) return
    setInputValue('')
    setIsProcessing(true)
    setTxState('PARSING')
    setMessages((items) => [...items, { id: makeId(), kind: 'text', role: 'user', text: trimmed, time: timeNow() }, { id: 'typing', kind: 'typing', text: 'NovaAgent is thinking...', time: timeNow() }])
    await delay(350)
    if (pendingIntent) {
      setMessages((items) => items.filter((message) => message.id !== 'typing'))
      await continuePendingIntent(trimmed)
      setIsProcessing(false)
      return
    }
    const action = await aiProvider.parseIntent(trimmed, messages)
    setMessages((items) => items.filter((message) => message.id !== 'typing'))
    await handleAction(action)
    setIsProcessing(false)
  }

  async function handleAction(action: AgentAction) {
    if (action.type === 'UNKNOWN') {
      const pending = inferPendingIntent(action.clarificationQuestion)
      if (pending) setPendingIntent(pending)
      setTxState('NEEDS_CLARIFICATION')
      const options = action.clarificationQuestion.includes('receive') ? ['ETH', 'USDC', 'WBTC'] : action.clarificationQuestion.includes('WBTC') ? ['Use WBTC', 'Cancel'] : []
      setMessages((items) => [...items, { id: makeId(), kind: 'clarification', question: action.clarificationQuestion, options, time: timeNow() }])
      return
    }
    if (action.type === 'VIEW_HISTORY') {
      addAssistant(historyItems.length ? `You have ${historyItems.length} demo action in history.` : 'No transaction history yet.')
      setTab('history')
      setTxState('IDLE')
      return
    }
    if (action.type === 'CHAT') {
      addAssistant(action.response)
      setTxState('IDLE')
      return
    }
    if (action.type === 'GET_PRICE') {
      setPendingIntent(null)
      addAssistant(`Demo price for ${action.token}: ETH is $3,118.42. Quotes are simulated in Demo Mode.`)
      setTxState('IDLE')
      return
    }
    if (action.type === 'TRANSFER') {
      setPendingIntent(null)
      addAssistant(`I prepared a transfer preview for ${action.amount} ${action.token}. Transfer execution will be added after swap flow.`)
      setTxState('IDLE')
      return
    }
    if (!validateSwapAction(action)) {
      addAssistant('I cannot validate that swap. Please use RIT, ETH, USDC, or WBTC on Ritual Testnet and keep the amount under 100.')
      setTxState('TRANSACTION_FAILED')
      return
    }
    const params: SwapParams = { amount: action.amount, tokenIn: action.tokenIn as TokenSymbol, tokenOut: action.tokenOut as TokenSymbol, network: action.network ?? 'ritual-testnet' }
    setPendingIntent(null)
    setPendingSwap(params)
    addAssistant(await aiProvider.explainAction(action))
    setTxState('FETCHING_QUOTE')
    const quote = await mockSwapProvider.getQuote(params)
    setActiveQuote(quote)
    setTxState(quote.approvalRequired ? 'APPROVAL_REQUIRED' : 'QUOTE_READY')
    setMessages((items) => [...items, { id: makeId(), kind: 'text', role: 'assistant', text: `I found a route for ${quote.amount} ${quote.tokenIn} to ${quote.tokenOut}. Review the simulation before any wallet confirmation.`, time: timeNow() }, { id: makeId(), kind: 'swap-preview', quote, time: timeNow() }])
  }

  async function answerClarification(answer: string) {
    if (answer === 'Cancel') {
      setPendingIntent(null)
      addAssistant('Cancelled. No action was executed.')
      setTxState('IDLE')
      return
    }
    const normalized = answer === 'Use WBTC' ? 'WBTC' : answer
    await submitMessage(normalized)
  }

  async function continuePendingIntent(answer: string) {
    if (!pendingIntent) return
    if (pendingIntent.type === 'GET_PRICE') {
      const token = findToken(answer)
      if (!token) {
        addClarification('Which token price would you like to check?', ['RIT', 'ETH', 'USDC', 'WBTC'])
        return
      }
      setPendingIntent(null)
      await handleAction({ type: 'GET_PRICE', token })
      return
    }
    if (pendingIntent.type === 'TRANSFER') {
      const params = { ...pendingIntent.params }
      if (pendingIntent.step === 'token') {
        const token = findToken(answer)
        if (!token) {
          addClarification('Which token would you like to send?', ['RIT', 'ETH', 'USDC', 'WBTC'])
          return
        }
        params.token = token
        setPendingIntent({ type: 'TRANSFER', params, step: 'amount' })
        addClarification(`How much ${token} would you like to send?`, [])
        return
      }
      if (pendingIntent.step === 'amount') {
        const amount = findAmount(answer)
        if (!amount) {
          addClarification(`How much ${params.token} would you like to send?`, [])
          return
        }
        params.amount = amount
        setPendingIntent({ type: 'TRANSFER', params, step: 'recipient' })
        addClarification('What recipient address should receive the tokens?', [])
        return
      }
      const recipient = answer.match(/0x[a-fA-F0-9]{40}/)?.[0]
      if (!params.amount || !params.token || !recipient) {
        addClarification('What recipient address should receive the tokens?', [])
        return
      }
      setPendingIntent(null)
      await handleAction({ type: 'TRANSFER', amount: params.amount, token: params.token, recipient })
      return
    }
    const params = { ...pendingIntent.params }
    if (pendingIntent.step === 'tokenIn') {
      const tokenIn = findToken(answer)
      if (!tokenIn) {
        addClarification('Which token would you like to swap from?', ['RIT', 'ETH', 'USDC', 'WBTC'])
        return
      }
      params.tokenIn = tokenIn
      setPendingIntent({ type: 'SWAP', params, step: 'amount' })
      addClarification(`How much ${tokenIn} would you like to swap?`, [])
      return
    }
    if (pendingIntent.step === 'amount') {
      const amount = findAmount(answer)
      if (!amount) {
        addClarification(`How much ${params.tokenIn} would you like to swap?`, [])
        return
      }
      params.amount = amount
      setPendingIntent({ type: 'SWAP', params, step: 'tokenOut' })
      addClarification('Which token would you like to receive?', tokenSymbols.filter((symbol) => symbol !== params.tokenIn))
      return
    }
    const tokenOut = findToken(answer)
    if (!params.amount || !params.tokenIn || !tokenOut) {
      addClarification('Which token would you like to receive?', tokenSymbols.filter((symbol) => symbol !== params.tokenIn))
      return
    }
    await handleAction({ type: 'SWAP', amount: params.amount, tokenIn: params.tokenIn, tokenOut })
  }

  function addClarification(question: string, options: string[]) {
    setTxState('NEEDS_CLARIFICATION')
    setMessages((items) => [...items, { id: makeId(), kind: 'clarification', question, options, time: timeNow() }])
  }

  function reviewQuote() {
    if (!activeQuote) return
    const simulation = buildSwapSimulation(activeQuote)
    setActiveSimulation(simulation)
    setTxState('APPROVAL_REQUIRED')
    setMessages((items) => [...items, { id: makeId(), kind: 'simulation', simulation, time: timeNow() }])
  }

  async function approveToken() {
    if (!pendingSwap) return
    setMessages((items) => [...items, { id: makeId(), kind: 'approval', state: 'AWAITING_APPROVAL_SIGNATURE', text: 'Review accepted locally. No token approval transaction was sent.', time: timeNow() }])
    await mockSwapProvider.getApprovalTransaction(pendingSwap as SwapParams)
    setTxState('READY_TO_SWAP')
    setMessages((items) => [...items, { id: makeId(), kind: 'approval', state: 'READY_TO_SWAP', text: 'Ready for wallet confirmation: record the reviewed action on Ritual testnet.', time: timeNow() }])
  }

  async function executeSwap() {
    if (!pendingSwap || !activeQuote || txState !== 'READY_TO_SWAP') return
    const simulation = activeSimulation ?? buildSwapSimulation(activeQuote)
    if (!activeSimulation) setActiveSimulation(simulation)
    setTxState('AWAITING_SWAP_SIGNATURE')
    setMessages((items) => [...items, { id: makeId(), kind: 'transaction', state: 'AWAITING_SWAP_SIGNATURE', text: 'Wallet boundary: confirm only if the simulation matches your intent.', time: timeNow() }])
    try {
      const metadata = JSON.stringify({ quote: activeQuote, simulation, reviewedAt: new Date().toISOString() })
      const recipient = wallet.startsWith('0x') ? wallet as `0x${string}` : undefined
      const transactions = recipient ? buildSwapTransactions(activeQuote, recipient) : undefined
      const url = ritualRegistry.buildSigningUrl(transactions ? 'SWAP_EXECUTE' : 'SWAP_REVIEWED', metadata, transactions)
      if (!url) throw new Error('Ritual registry address is not configured.')
      window.open(url, '_blank', 'noopener,noreferrer')
      setTxState('TRANSACTION_PENDING')
      setMessages((items) => [...items, { id: makeId(), kind: 'transaction', state: 'TRANSACTION_PENDING', text: 'Opened the NovaAgent signing page. Confirm there with your wallet to record this action on Ritual testnet.', time: timeNow() }])
      setHistoryItems((items) => [{ action: `${activeQuote.amount} ${activeQuote.tokenIn} to ${activeQuote.tokenOut}`, status: 'awaiting wallet signature', label: 'Signing page opened', time: new Date().toLocaleString() }, ...items])
    } catch (error) {
      setTxState('TRANSACTION_FAILED')
      const message = error instanceof Error ? error.message : 'Wallet rejected or registry transaction failed.'
      setMessages((items) => [...items, { id: makeId(), kind: 'transaction', state: 'TRANSACTION_FAILED', text: message, time: timeNow() }])
    }
  }

  function cancelSwap() {
    resetActionState()
    addAssistant('Cancelled. No additional action was executed.')
  }

  function resetActionState() {
    setActiveQuote(null)
    setPendingSwap(null)
    setPendingIntent(null)
    setActiveSimulation(null)
    setTxState('IDLE')
  }

  function handleQuickAction(action: QuickAction) {
    if ('action' in action && action.action === 'OPEN_HISTORY') {
      setTab('history')
      if (historyItems.length === 0) addAssistant('No transaction history yet.')
      return
    }
    if ('message' in action) {
      resetActionState()
      submitMessage(action.message)
    }
  }

  return (
    <main className="extension-shell">
      <ExtensionHeader wallet={wallet} onConnect={connectWallet} />
      <nav className="tabbar">{(['chat', 'scheduled', 'history', 'settings'] as Tab[]).map((item) => <button className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item} title={item}>{item === 'chat' ? <MessageSquare /> : item === 'scheduled' ? <Clock3 /> : item === 'history' ? <History /> : <Cog />}</button>)}</nav>
      {tab === 'chat' && <ChatView messages={messages} txState={txState} inputValue={inputValue} setInputValue={setInputValue} submitMessage={submitMessage} isProcessing={isProcessing} onQuickAction={handleQuickAction} onClarification={answerClarification} onCancel={cancelSwap} onReview={reviewQuote} onApprove={approveToken} onExecute={executeSwap} />}
      {tab === 'scheduled' && <SettingsView title="Scheduled Actions" rows={['Heartbeat: every 16 minutes in Demo Mode', 'On-chain liveness cap: ~16.6 minutes', 'Ready actions still require wallet approval']} />}
      {tab === 'history' && <HistoryView items={historyItems} />}
      {tab === 'settings' && <SettingsView title="Settings" rows={[`AI provider: ${parseIntentUrl ? 'OpenRouter backend parser configured' : 'Local fallback parser'}`, `Ritual RPC: ${ritualTestnet.rpcUrl}`, `Registry: ${registryAddress ?? 'not configured'}`, 'Ritual LLM/HTTP: adapter TODO until live precompile wiring', 'DEMO_MODE=true', 'Max swap limit: 100 tokens', 'Default slippage: 0.50%']} />}
    </main>
  )
}

function ExtensionHeader({ wallet, onConnect }: { wallet: string; onConnect: () => void }) {
  return <header className="extension-header"><div className="brand"><div className="ritual-logo">N</div><div><strong>NovaAgent</strong><span>Onchain Assistant</span><small>Built for Ritual</small></div></div><WalletStatus wallet={wallet} onConnect={onConnect} /></header>
}

function WalletStatus({ wallet, onConnect }: { wallet: string; onConnect: () => void }) {
  return <div className="wallet-status"><span>Connected</span><button onClick={onConnect}><Wallet size={13} /> {`${wallet.slice(0, 6)}...${wallet.slice(-4)}`}</button></div>
}

function ChatView(props: { messages: ChatMessage[]; txState: TransactionState; inputValue: string; setInputValue: (value: string) => void; submitMessage: (value?: string) => void; isProcessing: boolean; onQuickAction: (action: QuickAction) => void; onClarification: (answer: string) => void; onCancel: () => void; onReview: () => void; onApprove: () => void; onExecute: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }) }, [props.messages])
  return <section className="chat-view"><div className="chat-scroll" ref={scrollRef}>{props.messages.map((message) => <ChatMessageBubble key={message.id} message={message} txState={props.txState} onClarification={props.onClarification} onCancel={props.onCancel} onReview={props.onReview} onApprove={props.onApprove} onExecute={props.onExecute} />)}</div><QuickPrompts onSelect={props.onQuickAction} /><ChatComposer value={props.inputValue} onChange={props.setInputValue} onSubmit={props.submitMessage} disabled={props.isProcessing} /></section>
}

function ChatMessageBubble({ message, txState, onClarification, onCancel, onReview, onApprove, onExecute }: { message: ChatMessage; txState: TransactionState; onClarification: (answer: string) => void; onCancel: () => void; onReview: () => void; onApprove: () => void; onExecute: () => void }) {
  if (message.kind === 'typing') return <TypingIndicator text={message.text} />
  if (message.kind === 'clarification') return <ClarificationCard question={message.question} options={message.options} onSelect={onClarification} />
  if (message.kind === 'swap-preview') return <SwapPreviewCard quote={message.quote} txState={txState} onCancel={onCancel} onReview={onReview} onApprove={onApprove} onExecute={onExecute} />
  if (message.kind === 'simulation') return <SimulationCard simulation={message.simulation} />
  if (message.kind === 'approval') return <ApprovalStatusCard text={message.text} state={message.state} />
  if (message.kind === 'transaction') return <TransactionStatusCard text={message.text} state={message.state} />
  return <div className={`message-bubble ${message.role}`}><span>{message.text}</span><time>{message.time}</time></div>
}

function ChatComposer({ value, onChange, onSubmit, disabled }: { value: string; onChange: (value: string) => void; onSubmit: () => void; disabled: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  function submit(event?: FormEvent) {
    event?.preventDefault()
    onSubmit()
  }
  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      onSubmit()
    }
  }
  return <form className="chat-composer" onSubmit={submit}><textarea ref={ref} value={value} onChange={(event) => onChange(event.target.value.slice(0, 240))} onKeyDown={keyDown} disabled={disabled} placeholder="Ask NovaAgent to swap, send, check or schedule..." rows={1} /><button disabled={disabled || !value.trim()} aria-label="Send message to NovaAgent"><Send size={17} /></button></form>
}

function TypingIndicator({ text }: { text: string }) {
  return <div className="typing"><Loader2 size={15} className="spin" /> {text}</div>
}

function QuickPrompts({ onSelect }: { onSelect: (action: QuickAction) => void }) {
  return <div className="quick-prompts">{QUICK_ACTIONS.map((action) => <button onClick={() => onSelect(action)} key={action.id}>{action.label}</button>)}</div>
}

function ClarificationCard({ question, options, onSelect }: { question: string; options: string[]; onSelect: (answer: string) => void }) {
  return <div className="agent-card"><strong>{question}</strong>{options.length > 0 && <div className="quick-replies">{options.map((option) => <button onClick={() => onSelect(option)} key={option}>{option}</button>)}</div>}</div>
}

function SwapPreviewCard({ quote, txState, onCancel, onReview, onApprove, onExecute }: { quote: SwapQuote; txState: TransactionState; onCancel: () => void; onReview: () => void; onApprove: () => void; onExecute: () => void }) {
  const canExecute = txState === 'READY_TO_SWAP'
  return <div className="swap-card"><div className="card-head"><strong>Swap Intent Preview</strong><span>{quote.label}</span></div><dl><div><dt>From token</dt><dd>{quote.tokenIn}</dd></div><div><dt>Amount</dt><dd>{quote.amount} {quote.tokenIn}</dd></div><div><dt>To token</dt><dd>{quote.tokenOut}</dd></div><div><dt>Estimated received</dt><dd>{quote.estimatedReceived}</dd></div><div><dt>Exchange rate</dt><dd>{quote.exchangeRate}</dd></div><div><dt>Network</dt><dd>Ritual Testnet</dd></div><div><dt>Router</dt><dd>{quote.router}</dd></div><div><dt>Estimated gas</dt><dd>{quote.gasFee}</dd></div><div><dt>Price impact</dt><dd>{quote.priceImpact}</dd></div><div><dt>Slippage</dt><dd>{quote.slippage}</dd></div><div><dt>Quote expires</dt><dd>{quote.expiresAt}</dd></div><div><dt>Wallet balance</dt><dd>{quote.walletBalance}</dd></div></dl><div className="warning"><Shield size={14} /> {quote.warnings[0]}</div><div className="card-actions"><button onClick={onCancel}>Cancel</button><button onClick={onReview}>Simulate</button>{quote.approvalRequired && <button onClick={onApprove} disabled={!['APPROVAL_REQUIRED', 'QUOTE_READY'].includes(txState)}>Accept Review</button>}<button className="primary" onClick={onExecute} disabled={!canExecute}>Record on Ritual</button></div></div>
}

function SimulationCard({ simulation }: { simulation: TransactionSimulation }) {
  return <div className="simulation-card"><div className="card-head"><strong>{simulation.title}</strong><span>Before signing</span></div><SimulationSection title="Balance diff" rows={simulation.balanceDiff} /><SimulationSection title="Approval diff" rows={simulation.approvalDiff} /><SimulationSection title="Recipient diff" rows={simulation.recipientDiff} /><div className="warning"><Shield size={14} /> {simulation.signingBoundary}</div></div>
}

function SimulationSection({ title, rows }: { title: string; rows: string[] }) {
  return <div className="simulation-section"><strong>{title}</strong>{rows.map((row) => <p key={row}>{row}</p>)}</div>
}

function ApprovalStatusCard({ text, state }: { text: string; state: TransactionState }) {
  return <div className="status-card">{state === 'READY_TO_SWAP' ? <CheckCircle2 size={16} /> : <Loader2 size={16} className="spin" />} {text}</div>
}

function TransactionStatusCard({ text, state }: { text: string; state: TransactionState }) {
  const Icon = state === 'TRANSACTION_CONFIRMED' ? CheckCircle2 : state === 'TRANSACTION_FAILED' ? XCircle : Loader2
  return <div className="status-card"><Icon size={16} className={state.includes('AWAITING') || state === 'TRANSACTION_PENDING' ? 'spin' : ''} /> {text}</div>
}

function HistoryView({ items }: { items: HistoryItem[] }) {
  return <section className="panel-view"><h2>History</h2>{items.length === 0 ? <p>No actions yet.</p> : items.map((item) => <div className="history-row" key={item.time}><strong>{item.action}</strong><span>{item.label}</span><small>{item.status} · {item.time}</small></div>)}</section>
}

function SettingsView({ title, rows }: { title: string; rows: string[] }) {
  return <section className="panel-view"><h2>{title}</h2>{rows.map((row) => <p key={row}>{row}</p>)}</section>
}

export default App
