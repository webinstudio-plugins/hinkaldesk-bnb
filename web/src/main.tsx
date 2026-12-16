import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { gsap } from 'gsap'
import {
  ArrowUpRight,
  PanelLeft,
  ChevronRight,
  ArrowLeftRight,
  Bot,
  ScanEye,
  Layers3,
  BookOpen,
  KeyRound,
  ShieldCheck,
  Box,
  Coins,
  Cpu,
  CircleCheck,
  ChevronDown,
  RefreshCw,
  Network,
  Menu,
  X,
  Activity,
  ExternalLink,
  Globe2,
  LockKeyhole,
} from 'lucide-react'
import { contracts, initial, names, newSession, telemetry } from './lib/hinkalClient'
import { Coin, CopyButton, Dialog, short } from './ui'
import Studio, { http } from './Studio'
import { Agent, Disclosure, Architecture } from './Modules'
import Landscape from './Landscape'
import './fonts.css'
import './style.css'

const pages = [
  {
    id: 'studio',
    name: 'Transaction Studio',
    icon: ArrowLeftRight,
    desc: 'Shield treasury flows on BNB Chain to protect vendor relationships, swap strategies and runway.',
  },
  {
    id: 'agents',
    name: 'AI Agent Payments',
    icon: Bot,
    desc: 'Test payment limits and inspect private settlement calls before giving an autonomous agent access to funds.',
  },
  {
    id: 'disclosure',
    name: 'Selective Disclosure',
    icon: ScanEye,
    desc: 'Share selected settlement records with an auditor while keeping spending authority private.',
  },
  {
    id: 'architecture',
    name: 'Privacy Architecture',
    icon: Layers3,
    desc: 'Review the trust assumptions behind Hinkal settlement, from private notes to remote proving.',
  },
]
const titles = {
  chains: 'Supported chains',
  tokens: 'BNB Chain tokens',
  contracts: 'Contract registry',
  enclave: 'Enclave telemetry',
  key: 'Session key',
  block: 'BNB Chain Mainnet',
}
type Popup = keyof typeof titles
const route = () => pages.find((p) => p.id === location.hash.slice(1)) ?? pages[0]
function App() {
  const [page, go] = useState(route)
  const [popup, open] = useState<Popup>()
  const [nav, toggle] = useState(false)
  const [collapsed, collapse] = useState(false)
  const [network, set] = useState(initial)
  const [busy, loading] = useState(true)
  const [session, rotate] = useState(newSession)
  const [search, filter] = useState('')
  const content = useRef<HTMLDivElement>(null)
  const refreshing = useRef(false)
  const refresh = async () => {
    if (refreshing.current) return
    refreshing.current = true
    loading(true)
    try {
      set(await telemetry())
    } finally {
      refreshing.current = false
      loading(false)
    }
  }
  useEffect(() => {
    function change() {
      go(route())
      window.scrollTo(0, 0)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') toggle(false)
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', escape)
    refresh()
    const timer = setInterval(() => {
      if (!document.hidden) refresh()
    }, 30000)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('.intro,.metrics,.split>section,.matrix,.trace', {
        y: 9,
        opacity: 0.72,
        stagger: 0.045,
        duration: 0.36,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
      })
    }, content)
    return () => ctx.revert()
  }, [page])
  const { chains, tokens, checks, block, digest, liveTokens } = network
  const count = checks.filter(Boolean).length
  function show(k: Popup) {
    open(k)
    toggle(false)
    filter('')
  }
  const items = [
    {
      name: 'Block height',
      k: 'block',
      icon: Box,
      value: block ? '#' + block.toLocaleString('en-US') : busy ? 'Syncing…' : 'Unavailable',
      ok: !!block,
    },
    {
      name: 'Hinkal contracts',
      k: 'contracts',
      icon: ShieldCheck,
      value: checks.length ? count + '/4 verified' : busy ? 'Checking…' : 'Unchecked',
      ok: count === 4,
    },
    {
      name: 'Supported tokens',
      k: 'tokens',
      icon: Coins,
      value: tokens.length + (liveTokens ? ' tokens' : ' cached'),
      ok: liveTokens,
    },
    { name: 'Proving enclave', k: 'enclave', icon: Cpu, value: 'AMD SEV', ok: !!digest },
  ] as const
  return (
    <div className={'app' + (collapsed ? ' compact' : '') + (nav ? ' open' : '')}>
      {nav && <button className="scrim" aria-label="Close navigation" onClick={() => toggle(false)} />}
      <aside>
        <a href="#studio" className="brand" onClick={() => toggle(false)}>
          <img src="/mark.svg" alt="" /> <strong>HinkalDesk</strong>
          <b>BNB</b>
        </a>
        <button className="mobile close icon" aria-label="Close menu" onClick={() => toggle(false)}>
          <X />
        </button>
        <nav>
          <h4>Workbench</h4>
          {pages.map((p) => (
            <a
              key={p.id}
              title={p.name}
              aria-current={p === page ? 'page' : undefined}
              href={'#' + p.id}
              onClick={() => toggle(false)}
            >
              <p.icon />
              <span>{p.name}</span>
            </a>
          ))}
          <h4>Resources</h4>
          <button title="Network registry" onClick={() => show('chains')}>
            <Network />
            <span>Network registry</span>
          </button>
          <button title="Contracts" onClick={() => show('contracts')}>
            <ShieldCheck />
            <span>Contracts</span>
          </button>
          <a title="Hinkal Docs" href="https://hinkal.io/docs" target="_blank" rel="noreferrer">
            <BookOpen />
            <span>Hinkal Docs</span>
            <ArrowUpRight className="end" />
          </a>
        </nav>
        <div className="railFoot">
          <div>
            <Activity />
            <span>Hinkal API</span>
            <i className={liveTokens ? 'dot' : ''} />
          </div>
          <small>{liveTokens ? 'api.hinkal.io' : busy ? 'Connecting…' : 'Registry offline'}</small>
        </div>
      </aside>
      <main>
        <header>
          <button className="icon desktop" aria-label="Toggle sidebar" onClick={() => collapse(!collapsed)}>
            <PanelLeft />
          </button>
          <button className="icon mobile" aria-label="Open navigation" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <a className="mobile mobileBrand" href="#studio">
            <img src="/mark.svg" alt="HinkalDesk" />
            <b>HinkalDesk</b>
          </a>
          <div className="crumb">
            Workbench
            <ChevronRight />
            <strong>{page.name}</strong>
          </div>
          <div className="end row">
            <button className="network" onClick={() => show('chains')}>
              <Coin symbol="BNB" />
              BNB Chain <span>Mainnet</span>
              <ChevronDown />
            </button>
            <button className="secondary" onClick={() => show('key')}>
              <KeyRound />
              Session key
            </button>
          </div>
        </header>
        <div className="content" ref={content}>
          <div className="intro">
            <Landscape />
            <div className="headline">
              <div className="kicker">
                <span />
                Shielded settlement
              </div>
              <h1>{page.name}</h1>
              <p>{page.desc}</p>
            </div>
          </div>
          <div className="metrics">
            {items.map((m) => (
              <button key={m.k} onClick={() => show(m.k)}>
                <i>
                  <m.icon />
                </i>
                <span>
                  {m.name}
                  <strong>
                    {m.value}
                    {m.ok && (m.k === 'block' || m.k === 'enclave' ? <b className="dot" /> : <CircleCheck />)}
                  </strong>
                </span>
              </button>
            ))}
            <button
              className="icon"
              title="Refresh telemetry"
              aria-label="Refresh telemetry"
              disabled={busy}
              onClick={refresh}
            >
              <RefreshCw className={busy ? 'spin' : ''} />
            </button>
          </div>
          {page.id === 'studio' && <Studio session={session} network={network} />}
          {page.id === 'agents' && <Agent network={network} />}
          {page.id === 'disclosure' && <Disclosure />}
          {page.id === 'architecture' && <Architecture />}
          <footer>
            HinkalDesk BNB <span>·</span> Mainnet 56 <span>·</span> Local workbench
          </footer>
        </div>
      </main>
      {popup && (
        <Dialog title={titles[popup]} close={() => open(undefined)}>
          {popup === 'chains' && (
            <>
              <p>Settlement is fixed to BNB Chain (56). Hinkal supports {chains.length || '—'} networks.</p>
              {chains.map((c) => (
                <div className="entry" key={c.chainId}>
                  {c.chainId === 56 ? <Coin symbol="BNB" /> : <Globe2 />}
                  {c.name}
                  <code>{c.chainId}</code>
                </div>
              ))}
              {!chains.length && <p>{busy ? 'Loading registry…' : 'Chain registry unavailable.'}</p>}
            </>
          )}
          {popup === 'contracts' && (
            <>
              <p>
                Non-empty BSC bytecode checks at the official addresses. These checks do not audit the code.
              </p>
              {names.map((n, i) => (
                <div key={n} className="contract">
                  <div className="row">
                    <strong>Hinkal{n === 'Core' ? '' : n}.sol</strong>
                    <span className={checks[i] ? 'good' : ''}>
                      {checks[i] ? 'Bytecode verified' : 'Unconfirmed'}
                    </span>
                  </div>
                  <a
                    href={'https://bscscan.com/address/' + contracts[n] + '#code'}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {contracts[n]} <ExternalLink />
                  </a>
                </div>
              ))}
              <p>
                Core and helper registry ·{' '}
                {network.registry === undefined
                  ? 'Unavailable'
                  : network.registry
                    ? 'Addresses match'
                    : 'Mismatch'}
              </p>
            </>
          )}
          {popup === 'tokens' && (
            <>
              <p>
                {liveTokens ? 'api.hinkal.io · Live registry' : 'Offline snapshot'} · {tokens.length} assets
              </p>
              <input
                aria-label="Filter tokens"
                value={search}
                onChange={(e) => filter(e.target.value)}
                placeholder="Search by token or address"
              />
              {tokens
                .filter((t) => (t.name + t.symbol + t.address).toLowerCase().includes(search.toLowerCase()))
                .map((t) => (
                  <div key={t.address} className="entry">
                    <Coin symbol={t.symbol} />
                    {t.symbol}
                    <code title={t.address}>{short(t.address)}</code>
                    <CopyButton value={t.address} />
                  </div>
                ))}
            </>
          )}
          {popup === 'block' && (
            <>
              <p>
                Chain ID 56 ·{' '}
                {block ? 'Latest observed block #' + block.toLocaleString('en-US') : 'RPC unavailable'}
              </p>
              <code>https://bsc-dataseed.binance.org</code>
              {block && (
                <a target="_blank" rel="noreferrer" href={'https://bscscan.com/block/' + block}>
                  Inspect on BscScan <ExternalLink />
                </a>
              )}
            </>
          )}
          {popup === 'enclave' && (
            <>
              <h3>
                <Cpu />
                AMD SEV · GCP Confidential VM
              </h3>
              <p>
                {digest
                  ? 'Attestation response received. Reported image digest'
                  : 'Attestation response unavailable.'}
              </p>
              {digest && <code>{digest}</code>}
              <p>
                Remote proving is configured in the SDK example. This browser does not validate the JWT or
                attest the hardware.
              </p>
            </>
          )}
          {popup === 'key' ? (
            <>
              <p>
                <LockKeyhole /> Ephemeral secp256k1 key · In memory only
              </p>
              <label>Signer address</label>
              <code>{session.key.address}</code>
              <label>Compressed public key</label>
              <code>{session.body.clientPublicKey}</code>
              <p>
                A local demo wallet signs the session message. No API session is opened. Rotation replaces the
                key and session ID.
              </p>
              <CopyButton
                value={http(session, '/create-session', session.body).copy}
                label="Copy signed session request"
              />
              <button className="primary" onClick={() => rotate(newSession())}>
                <RefreshCw />
                Rotate session key
              </button>
            </>
          ) : (
            <button className="secondary" disabled={busy} onClick={refresh}>
              <RefreshCw />
              {busy ? 'Refreshing…' : 'Refresh data'}
            </button>
          )}
        </Dialog>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
