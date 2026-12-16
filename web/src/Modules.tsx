import { useState } from 'react'
import { isAddress } from 'ethers'
import {
  Bot,
  FileCheck2,
  Fingerprint,
  ShieldCheck,
  Network as Nodes,
  KeyRound,
  BookOpen,
  Check,
} from 'lucide-react'
import { disclose, hierarchy, verify, issuer, policy, validAmount, type Network } from './lib/hinkalClient'
import { Terminal, pretty, CopyButton, short } from './ui'

const tools = [
  'private_send',
  'private_transfer',
  'deposit',
  'withdraw',
  'get_wallet_addresses',
  'list_chains',
  'list_tokens',
  'get_contract_addresses',
]
const config = pretty({ mcpServers: { hinkal: { command: 'npx', args: ['-y', '@hinkal/mcp@latest'] } } })
export function Agent({ network }: { network: Network }) {
  const [tool, pick] = useState(tools[0])
  const [intent, type] = useState('Pay 250 USDT privately to vendor via BNB Chain private_send')
  const [cap, limit] = useState('500')
  const [allowed, allow] = useState(['USDT', 'USDC', 'BNB'])
  const [recipient, to] = useState(issuer)
  const [tested, test] = useState(false)
  const [tab, view] = useState('JSON-RPC')
  const payment = tools.indexOf(tool) < 4
  const match = intent
    .trim()
    .match(
      /^(?:pay|send|withdraw|deposit|transfer)\s+(\d+(?:\.\d+)?)\s+(\w+)(?: privately)?(?: to vendor)?(?: via BNB Chain)?(?: (private_send|private_transfer|deposit|withdraw))?$/i,
    )
  const amount = match?.[1] ?? ''
  const token = network.tokens.find((t) => t.symbol.toLowerCase() === match?.[2].toLowerCase())
  const tokenAddress = token?.symbol ?? match?.[2] ?? ''
  const base = { chainId: 56, tokenAddress }
  const args =
    tool === 'private_send'
      ? { ...base, recipients: [{ address: recipient, amount }] }
      : tool === 'private_transfer'
        ? { ...base, recipient, amount }
        : tool === 'withdraw'
          ? { ...base, toAddress: recipient, amount }
          : tool === 'deposit'
            ? { ...base, amount }
            : tool === 'list_tokens'
              ? { chainId: 56 }
              : {}
  const fail = !payment
    ? null
    : !match
      ? 'Use “Pay 250 USDT” or the sample intent.'
      : match[3] && match[3] !== tool
        ? 'Intent and tool do not match'
        : !token
          ? 'Unsupported token'
          : !validAmount(amount, token.decimals)
            ? 'Invalid amount or precision'
            : tool !== 'deposit' && !isAddress(recipient)
              ? 'Invalid recipient'
              : policy(amount, tokenAddress, cap, allowed)
  const json = pretty({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: tool, arguments: args },
  })
  return (
    <>
      <div className="split agent">
        <section className="panel form" onChange={() => test(false)}>
          <h2>
            <Bot />
            Agent policy tester
          </h2>
          <div className="fields">
            <label>
              Stdio tool
              <select
                className="mono"
                value={tool}
                onChange={(e) => {
                  pick(e.target.value)
                  view('JSON-RPC')
                  type(intent.replace(/ (private_send|private_transfer|deposit|withdraw)$/i, ''))
                }}
              >
                {tools.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            {payment ? (
              <>
                <label>
                  Payment intent
                  <textarea value={intent} onChange={(e) => type(e.target.value)} />
                </label>
                {tool !== 'deposit' && (
                  <label>
                    Vendor address · demo
                    <input className="mono" value={recipient} onChange={(e) => to(e.target.value)} />
                  </label>
                )}
                <label>
                  Per-transaction cap · token units
                  <input inputMode="decimal" value={cap} onChange={(e) => limit(e.target.value)} />
                </label>
                <span className="label">Allowed BSC tokens</span>
                <div className="chips">
                  {allowed.map((s) => (
                    <button
                      key={s}
                      aria-label={'Remove ' + s}
                      onClick={() => {
                        test(false)
                        allow(allowed.filter((a) => a !== s))
                      }}
                    >
                      <Check />
                      {s} ×
                    </button>
                  ))}
                  <select
                    aria-label="Add allowed token"
                    value=""
                    onChange={(e) => allow([...allowed, e.target.value])}
                  >
                    <option disabled value="">
                      + Add
                    </option>
                    {network.tokens
                      .filter((t) => !allowed.includes(t.symbol))
                      .map((t) => (
                        <option key={t.address}>{t.symbol}</option>
                      ))}
                  </select>
                </div>
              </>
            ) : (
              <p>
                Read-only tool. Inspect the arguments for {tool.replaceAll('_', ' ')} without sending a wallet
                request.
              </p>
            )}
            <button
              className="primary"
              onClick={() => {
                test(true)
                view('JSON-RPC')
              }}
            >
              <ShieldCheck />
              Test policy
            </button>
            {tested && (
              <p role="status" className={fail ? 'bad' : 'good'}>
                {fail
                  ? 'Blocked · ' + fail
                  : 'Allowed · ' +
                    (payment ? amount + ' ' + tokenAddress + ' within policy' : 'Read-only tool')}
              </p>
            )}
          </div>
        </section>
        <Terminal
          title="MCP inspector"
          tabs={{ 'JSON-RPC': { text: json }, 'Client config': { text: config } }}
          active={tab}
          onTab={view}
          footer={
            <>
              <Bot />
              @hinkal/mcp 0.0.8 · Preview only
            </>
          }
        />
      </div>
      <section className="panel prose">
        <h2>
          Claude, Cursor & Antigravity <CopyButton value={config} label="Copy config" />
        </h2>
        <code>npx -y @hinkal/mcp@latest</code>
        <p>
          The stdio server creates a wallet identity on first use. Keep its keystore private. The checks here
          simulate one intent at a time. Enforce limits separately in your agent host before enabling
          payments.
        </p>
      </section>
    </>
  )
}

export function Disclosure() {
  const [scope, update] = useState({ from: '2026-12-01', until: '2026-12-31', counterparty: 'Kyoto Supply' })
  const [packet, set] = useState('')
  const [checked, check] = useState<boolean>()
  const [keys, generate] = useState(() => hierarchy())
  const bundle = disclose(scope)
  function validate() {
    try {
      check(verify(JSON.parse(packet)))
    } catch {
      check(false)
    }
  }
  return (
    <div className="split">
      <section
        className="panel form"
        onChange={() => {
          check(undefined)
          set('')
        }}
      >
        <h2>
          <FileCheck2 />
          Disclosure scope
        </h2>
        <div className="fields">
          <label>
            Counterparty
            <select
              value={scope.counterparty}
              onChange={(e) => update({ ...scope, counterparty: e.target.value })}
            >
              <option>Kyoto Supply</option>
              <option>Aoi Labs</option>
            </select>
          </label>
          <div className="dates">
            {(['from', 'until'] as const).map((d) => (
              <label key={d}>
                {d === 'from' ? 'From' : 'Through'}
                <input
                  type="date"
                  value={scope[d]}
                  onChange={(e) => update({ ...scope, [d]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <p>{bundle.data.records.length} matching demo settlements · Inclusive UTC dates</p>
          <h3>
            <KeyRound />
            Demo key hierarchy
          </h3>
          <div className="pair">
            Spending key <code>Fingerprint · {short(keys.spendingFingerprint)}</code>
          </div>
          <div className="pair">
            Nullifying key <code>{short(keys.nullifyingKey)}</code>
          </div>
          <div className="pair">
            Scoped viewing key <code>{short(bundle.data.viewingKey)}</code>
          </div>
          <button
            disabled={!scope.from || !scope.until || scope.from > scope.until}
            className="primary"
            onClick={() => {
              generate(hierarchy())
              set(pretty(bundle))
              check(undefined)
            }}
          >
            <Fingerprint />
            Sign disclosure package
          </button>
          <p>
            Demo issuer · {short(issuer)}. The package contains only matching records, a scoped key and signed
            integrity proof. The time window limits the records shared. Copies cannot be revoked.
          </p>
        </div>
      </section>
      <section className="panel form">
        <h2>
          <ShieldCheck />
          Auditor verification
        </h2>
        <div className="fields">
          <label>
            Disclosure JSON
            <textarea
              className="audit mono"
              value={packet}
              onChange={(e) => {
                set(e.target.value)
                check(undefined)
              }}
              placeholder="Sign a package or paste demo disclosure JSON here. Edit any record to test rejection."
            />
          </label>
          <div className="row">
            <CopyButton value={packet} label="Copy package" />
            <button className="secondary" disabled={!packet} onClick={validate}>
              Verify proof
            </button>
          </div>
          {checked !== undefined && (
            <p role="status" className={checked ? 'good' : 'bad'}>
              {checked
                ? 'Verified · Issuer, scope and record digest match.'
                : 'Rejected · Invalid package or altered contents.'}
            </p>
          )}
          <p>
            This reproducible demo uses a public test identity. Verification covers the signed data, not
            on-chain inclusion, completeness or a Hinkal zero-knowledge proof.
          </p>
        </div>
      </section>
    </div>
  )
}
const rows = [
  [
    'Shielded notes',
    'Unspent transaction outputs (UTXOs) are represented by commitments. BabyJubJub EdDSA-Poseidon authenticates spends, and nullifiers prevent reuse.',
    'Deposits and withdrawals expose public addresses, amounts and timing. Small pools can make correlation easier.',
  ],
  [
    'Remote proving',
    'generateProofRemotely: true sends proving inputs to a confidential VM on GCP using AMD SEV.',
    'Trust depends on the attested image, hardware and verification path. This client displays the reported digest without validating the attestation chain.',
  ],
  [
    'Local proving',
    'With generateProofRemotely: false, local snarkjs WASM builds proofs on the client.',
    'Local proving needs memory and compute. It does not protect a compromised device or hide RPC metadata.',
  ],
  [
    'Access controls',
    'KYC and Access Token screening can gate admission to a pool. Integrators must check current eligibility.',
    'Screening does not guarantee compliance. The studio does not verify user identity or sanctions status.',
  ],
  [
    'Selective disclosure',
    'The demo derives the nullifying key with Poseidon and hashes it with Keccak-256 for the viewing seed. A scope-specific digest binds exported records.',
    'The scoped package is application-level. A full SDK nullifying key could reveal broader balances and must stay private.',
  ],
  [
    'Agent authority',
    'The MCP server accepts stdio tool calls. Normal API sessions use a separate ephemeral signing key.',
    'A live session can authorize transactions. Test policies here do not constrain external MCP clients or exported configurations.',
  ],
]
export function Architecture() {
  return (
    <section className="panel matrix">
      <h2>
        <Nodes />
        Privacy & limitations matrix
        <a className="end" href="https://hinkal.io/docs" target="_blank" rel="noreferrer">
          <BookOpen />
          Docs
        </a>
      </h2>
      <div className="matrixRow head">
        <strong>Layer</strong>
        <strong>How it works</strong>
        <strong>Limits & trust</strong>
      </div>
      {rows.map(([title, a, b]) => (
        <div className="matrixRow" key={title}>
          <strong>{title}</strong>
          <p>{a}</p>
          <p>{b}</p>
        </div>
      ))}
    </section>
  )
}
