import Link from 'next/link'
import { ActivityBrowser } from '../../components/ActivityBrowser'
import { listActivities } from '../../lib/activity-store'

export default function ActivityPage() {
  const records = listActivities()
  return (
    <main className="site-shell">
      <header className="nav"><Link className="brand" href="/"><img src="/ritual-logo.png" alt="NovaAgent logo" /><span>NovaAgent</span></Link><nav className="nav-links"><Link href="/">Home</Link><Link href="/dashboard">Dashboard</Link><Link href="/dashboard/activity">Activity</Link><Link href="/dashboard/settings">Settings</Link></nav></header>
      <div className="dashboard-layout">
        <aside className="sidebar"><span className="badge">Activity</span><nav><Link href="/dashboard">Overview</Link><Link href="/dashboard/activity">Activity</Link><Link href="/dashboard/settings">Settings</Link></nav></aside>
        <section className="content">
          <div className="eyebrow">Extension History</div>
          <h1>Conversation and action records.</h1>
          <p>Records can be synchronized by the extension through the activity API. Demo records stay clearly marked as demo.</p>
          <ActivityBrowser records={records} />
        </section>
      </div>
    </main>
  )
}
