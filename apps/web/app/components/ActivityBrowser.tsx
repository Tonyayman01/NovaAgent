'use client'

import { useMemo, useState } from 'react'
import type { ActivityRecord } from '@ritual-action/shared'

const filters = ['All', 'Conversations', 'Swaps', 'Transfers', 'Price Checks', 'Scheduled', 'Completed', 'Pending', 'Failed']

export function ActivityBrowser({ records }: { records: ActivityRecord[] }) {
  const [activeFilter, setActiveFilter] = useState('All')
  const [selectedId, setSelectedId] = useState<string | undefined>(records[0]?.id)

  const filtered = useMemo(() => records.filter((record) => matchesFilter(record, activeFilter)), [records, activeFilter])
  const selected = filtered.find((record) => record.id === selectedId) ?? filtered[0]

  return (
    <>
      <div className="filters">
        {filters.map((filter) => (
          <button className={activeFilter === filter ? 'active' : ''} onClick={() => { setActiveFilter(filter); setSelectedId(undefined) }} key={filter}>
            {filter}
          </button>
        ))}
      </div>
      <div className="activity-list">
        {filtered.map((record) => (
          <button className="activity-row" onClick={() => setSelectedId(record.id)} key={record.id}>
            <div>
              <strong>{record.originalMessage}</strong>
              <div className="record-meta"><span className="badge">{record.source}</span><span className="badge">{record.isDemo ? 'Demo' : 'Live'}</span></div>
            </div>
            <span>{prettyCategory(record.category)}</span>
            <span>{record.status}</span>
            <small>{new Date(record.createdAt).toLocaleString()}</small>
          </button>
        ))}
      </div>
      {selected && <ActivityDrawer record={selected} />}
    </>
  )
}

function ActivityDrawer({ record }: { record: ActivityRecord }) {
  return (
    <aside className="drawer">
      <h3>Activity details</h3>
      <div className="details-grid">
        <div><dt>Original user message</dt><dd>{record.originalMessage}</dd></div>
        <div><dt>Agent response</dt><dd>{record.responseSummary ?? 'No response summary saved.'}</dd></div>
        <div><dt>Structured intent</dt><dd>{record.category}</dd></div>
        <div><dt>Wallet</dt><dd>{record.walletAddress ?? 'Not connected'}</dd></div>
        <div><dt>Status</dt><dd>{record.status}</dd></div>
        <div><dt>Network</dt><dd>{record.network ?? 'Not set'}</dd></div>
        <div><dt>Transaction</dt><dd>{record.transactionHash ?? 'No transaction hash'}</dd></div>
      </div>
      <h3>Action timeline</h3>
      <ol className="timeline">
        <li>Message received from Chrome Extension</li>
        <li>Intent parsed and validated</li>
        <li>{record.status === 'COMPLETED' ? 'Wallet confirmation completed' : 'Waiting for the next wallet-gated step'}</li>
      </ol>
    </aside>
  )
}

function matchesFilter(record: ActivityRecord, filter: string) {
  if (filter === 'All') return true
  if (filter === 'Conversations') return record.category === 'CHAT'
  if (filter === 'Swaps') return record.category === 'SWAP'
  if (filter === 'Transfers') return record.category === 'TRANSFER'
  if (filter === 'Price Checks') return record.category === 'PRICE_CHECK'
  if (filter === 'Scheduled') return record.category === 'SCHEDULED_ACTION'
  if (filter === 'Completed') return record.status === 'COMPLETED'
  if (filter === 'Pending') return record.status === 'PENDING' || record.status === 'AWAITING_APPROVAL'
  if (filter === 'Failed') return record.status === 'FAILED'
  return true
}

function prettyCategory(category: ActivityRecord['category']) {
  return category.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase())
}
