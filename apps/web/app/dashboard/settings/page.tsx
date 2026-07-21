import Link from 'next/link'
import { WalletPanel } from '../../components/WalletPanel'

const safety = [
  ['Maximum swap amount', '100 tokens'],
  ['Maximum slippage', '0.50%'],
  ['Allowed tokens', 'RIT, ETH, USDC, WBTC'],
  ['Allowed networks', 'Ritual Testnet'],
  ['Approved recipients', 'None saved'],
  ['Human approval required', 'Always'],
]

export default function SettingsPage() {
  return (
    <main className="site-shell">
      <header className="nav"><Link className="brand" href="/"><img src="/ritual-logo.png" alt="NovaAgent logo" /><span>NovaAgent</span></Link><nav className="nav-links"><Link href="/">Home</Link><Link href="/dashboard">Dashboard</Link><Link href="/dashboard/activity">Activity</Link><Link href="/dashboard/settings">Settings</Link></nav></header>
      <div className="dashboard-layout">
        <aside className="sidebar"><span className="badge">Settings</span><nav><Link href="/dashboard">Overview</Link><Link href="/dashboard/activity">Activity</Link><Link href="/dashboard/settings">Settings</Link></nav></aside>
        <section className="content">
          <div className="eyebrow">Agent Settings</div>
          <h1>Safety preferences and integration status.</h1>
          <p className="status-panel">The agent can prepare actions, but your wallet must approve every transaction.</p>
          <div className="settings-grid">
            <WalletPanel />
            <div className="status-panel">
              <h3>Agent preferences</h3>
              <div className="setting-row"><strong>Default network</strong><span>Ritual Testnet</span></div>
              <div className="setting-row"><strong>Response style</strong><span>Clear and concise</span></div>
              <div className="setting-row"><strong>Require confirmation</strong><span>Enabled</span></div>
              <div className="setting-row"><strong>Conversation history</strong><span>Demo data only</span></div>
            </div>
            <div className="status-panel">
              <h3>Action safety</h3>
              {safety.map(([label, value]) => <div className="setting-row" key={label}><strong>{label}</strong><span>{value}</span></div>)}
            </div>
            <div className="status-panel">
              <h3>AI status</h3>
              <div className="setting-row"><strong>Provider</strong><span>OpenRouter</span></div>
              <div className="setting-row"><strong>Status</strong><span>Connected</span></div>
              <div className="setting-row"><strong>Used for</strong><span>chat, intent, clarification, explanations</span></div>
              <h3>Planned Ritual integrations</h3>
              <div className="setting-row"><strong>Ritual LLM</strong><span>Planned</span></div>
              <div className="setting-row"><strong>Ritual HTTP</strong><span>Planned</span></div>
              <div className="setting-row"><strong>Ritual Scheduler</strong><span>Planned</span></div>
              <div className="setting-row"><strong>Ritual Secrets</strong><span>Planned</span></div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
