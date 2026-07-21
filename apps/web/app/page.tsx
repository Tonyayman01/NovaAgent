import Link from 'next/link'

const capabilities = [
  ['Chat', 'Ask questions and receive clear answers inside the extension.'],
  ['Swap', 'Prepare token swaps through natural-language commands.'],
  ['Send', 'Prepare transfers and confirm them with your wallet.'],
  ['Monitor', 'Check prices and create scheduled conditions.'],
  ['Explain', 'Understand gas, tokens, transactions, and onchain activity.'],
]

export default function Page() {
  return (
    <main className="site-shell">
      <Header />
      <section className="section hero">
        <div className="hero-copy">
          <div className="eyebrow">NovaAgent <span className="badge">Built for Ritual</span></div>
          <h1>Your onchain assistant, directly inside the browser.</h1>
          <p>Ask questions, prepare swaps, check prices, and manage onchain actions from a simple AI-powered browser extension.</p>
          <div className="cta-row">
            <a className="cta primary" href="/downloads/NovaAgent-extension.zip" download>Download Extension</a>
            <Link className="cta" href="/dashboard">Open Dashboard</Link>
            <a className="cta" href="#preview">View Demo</a>
          </div>
        </div>
        <ExtensionMockup />
      </section>

      <section className="section" id="preview">
        <div className="split">
          <div>
            <div className="eyebrow">Extension Preview</div>
            <h2>The conversation stays in the extension.</h2>
            <p>The companion website presents the product, shows activity history, manages settings, and explains status. It does not replace the browser-native agent.</p>
          </div>
          <ExtensionMockup enlarged />
        </div>
      </section>

      <section className="section">
        <div className="eyebrow">Capabilities</div>
        <h2>Natural language in. Reviewed actions out.</h2>
        <div className="grid">
          {capabilities.map(([title, text]) => (
            <article className="card" key={title}>
              <strong>{title}</strong>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section split">
        <div>
          <div className="eyebrow">How It Works</div>
          <h2>Simple flow, explicit confirmation.</h2>
          <p>OpenRouter powers conversation and intent understanding. Deterministic application logic validates actions before wallet confirmation.</p>
        </div>
        <ol className="steps">
          <li>Open the extension</li>
          <li>Talk to the agent</li>
          <li>Review the proposed action</li>
          <li>Confirm with your wallet</li>
        </ol>
      </section>

      <section className="section split">
        <div>
          <div className="eyebrow">Safety</div>
          <h2>Your wallet is the final gate.</h2>
          <p>The agent can prepare actions, but your wallet must approve every transaction. OpenRouter does not sign, execute, bypass token allowlists, or choose arbitrary contracts.</p>
        </div>
        <div className="status-panel">
          <h3>AI Provider: OpenRouter</h3>
          <span className="badge">Connected for development</span>
          <ul className="status-list">
            <li>Chat conversation <span>Live</span></li>
            <li>Intent understanding <span>Live</span></li>
            <li>Clarification questions <span>Live</span></li>
            <li>Action explanations <span>Live</span></li>
          </ul>
        </div>
      </section>

      <section className="section split">
        <div>
          <div className="eyebrow">Ritual Roadmap</div>
          <h2>Built for agent-powered onchain interaction.</h2>
          <p>This project combines AI conversation, wallet-aware actions, secure confirmation, browser-native access, and future Ritual-native infrastructure. It is not official Ritual software.</p>
        </div>
        <div className="status-panel">
          <h3>Planned Ritual integrations</h3>
          <ul className="status-list">
            <li>Ritual LLM <span>Planned</span></li>
            <li>Ritual HTTP <span>Planned</span></li>
            <li>Ritual Scheduler <span>Planned</span></li>
            <li>Ritual Secrets <span>Planned</span></li>
          </ul>
        </div>
      </section>

      <section className="section" id="install">
        <div className="status-panel">
          <div className="eyebrow">Install</div>
          <h2>Install NovaAgent in Chrome.</h2>
          <p>Download the extension package, unzip it, then load the unpacked folder in Chrome. The selected folder must contain manifest.json.</p>
          <ol className="install-steps">
            <li>Download NovaAgent Extension.</li>
            <li>Unzip the downloaded file.</li>
            <li>Open chrome://extensions and enable Developer mode.</li>
            <li>Click Load unpacked and select the unzipped NovaAgent folder.</li>
          </ol>
          <div className="cta-row">
            <a className="cta primary" href="/downloads/NovaAgent-extension.zip" download>Download Extension</a>
            <Link className="cta" href="/dashboard/activity">View Activity</Link>
          </div>
          <p className="install-note">Direct one-click Chrome installation requires publishing NovaAgent to the Chrome Web Store.</p>
        </div>
      </section>
      <Footer />
    </main>
  )
}

function Header() {
  return (
    <header className="nav">
      <Link className="brand" href="/">
        <img src="/ritual-logo.png" alt="NovaAgent logo" />
        <span>NovaAgent</span>
      </Link>
      <nav className="nav-links">
        <Link href="/">Home</Link>
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/dashboard/activity">Activity</Link>
        <Link href="/dashboard/settings">Settings</Link>
      </nav>
    </header>
  )
}

function ExtensionMockup({ enlarged = false }: { enlarged?: boolean }) {
  return (
    <div className="extension-mock" style={{ width: enlarged ? 'min(100%, 430px)' : undefined }}>
      <div className="mock-top">
        <div className="mock-brand">
          <img src="/ritual-logo.png" alt="" />
          <div>
            <strong>NovaAgent</strong>
            <div className="wallet-line">Onchain Assistant</div>
          </div>
        </div>
        <div className="wallet-line">Connected</div>
      </div>
      <div className="bubble user">I want to make a swap.</div>
      <div className="bubble">Sure. Which token would you like to swap from?</div>
      <div className="mock-card">
        <strong>Action Preview</strong>
        <dl>
          <div><dt>Action</dt><dd>Swap preparation</dd></div>
          <div><dt>Network</dt><dd>Wallet selected</dd></div>
          <div><dt>Status</dt><dd>Needs review</dd></div>
        </dl>
      </div>
      <div className="quick-actions">
        <span className="badge">Swap</span>
        <span className="badge">Send</span>
        <span className="badge">Check price</span>
      </div>
      <div className="mock-input">Ask NovaAgent to swap, send, check or schedule...</div>
    </div>
  )
}

function Footer() {
  return <footer className="footer">NovaAgent is an independent product built for the Ritual ecosystem. Wallet approval is always required.</footer>
}
