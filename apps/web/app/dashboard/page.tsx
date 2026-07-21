import Link from 'next/link'
import { listActivities } from '../lib/activity-store'
import { WalletPanel } from '../components/WalletPanel'

const summaries = [
  ['Conversations', '12'],
  ['Actions Prepared', '7'],
  ['Completed Actions', '3'],
  ['Pending Approvals', '1'],
  ['Scheduled Actions', '2'],
]

export default function DashboardPage() {
  const records = listActivities()
  return (
    <main className="site-shell">
      <DashboardHeader />
      <div className="dashboard-layout">
        <Sidebar />
        <section className="content">
          <div className="eyebrow">Dashboard</div>
          <h1>Wallet-aware activity for the extension.</h1>
          <p>The Chrome extension remains the main place to talk with the agent. This dashboard tracks prepared actions, approvals, settings, and integration status.</p>
          <div className="summary-grid">
            {summaries.map(([label, value]) => <article className="dashboard-card" key={label}><strong>{value}</strong><p>{label}</p></article>)}
          </div>
          <div className="split">
            <div>
              <h2>Recent activity</h2>
              <div className="activity-list">
                {records.slice(0, 4).map((record) => (
                  <Link className="activity-row" href={`/dashboard/activity?record=${record.id}`} key={record.id}>
                    <div><strong>{record.originalMessage}</strong><div className="record-meta"><span className="badge">{record.isDemo ? 'Demo' : 'Live'}</span><span className="badge">{record.source}</span></div></div>
                    <span>{record.category}</span>
                    <span>{record.status}</span>
                    <small>{new Date(record.createdAt).toLocaleString()}</small>
                  </Link>
                ))}
              </div>
            </div>
            <WalletPanel />
          </div>
        </section>
      </div>
    </main>
  )
}

function DashboardHeader() {
  return <header className="nav"><Link className="brand" href="/"><img src="/ritual-logo.png" alt="NovaAgent logo" /><span>NovaAgent</span></Link><nav className="nav-links"><Link href="/">Home</Link><Link href="/dashboard">Dashboard</Link><Link href="/dashboard/activity">Activity</Link><Link href="/dashboard/settings">Settings</Link></nav></header>
}

function Sidebar() {
  return <aside className="sidebar"><span className="badge">Chrome Extension Companion</span><nav><Link href="/dashboard">Overview</Link><Link href="/dashboard/activity">Activity</Link><Link href="/dashboard/settings">Settings</Link></nav></aside>
}
