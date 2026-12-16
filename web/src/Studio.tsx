import { useState } from 'react'
import { isAddress, parseUnits, recoverAddress } from 'ethers'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  Route,
  ShieldCheck,
  Fingerprint,
  Globe2,
  LockKeyhole,
  SlidersHorizontal,
  ChevronRight,
  CircleCheck,
  ScanEye,
  KeyRound,
} from 'lucide-react'
import {
  API,
  signRequest,
  transaction,
  validAmount,
  type Network,
  type Mode,
  type newSession,
} from './lib/hinkalClient'
import { Terminal, pretty, Tokens, short, Dialog, CopyButton } from './ui'

// Public recipientInfo from the SDK's deterministic test account.
const shielded =
  '0x2fa66ece5787be7eac7b4f07ec0b9d276c57cd9d7ff31e4aa992a94d17b67f42,14276430292415574276000963006986696127437302755253934623239358583699330080575,17760213078539128783675639224957474453089158968201651956765347239868534521589,4206973151930179022575025732020892313636397280303602003098059289828277805068,3591677211399932562095778020748904825080756303126795999284037849082889578278,0x4a298e18910327b30b00e0a2bc3aa1ee9acfc40415e9beeae56cdab58a587815'
const patterns = [
  { label: 'Deposit', flow: 'Public → Private', icon: ArrowDownToLine, mode: 'deposit' },
  { label: 'Transfer', flow: 'Private → Private', icon: ArrowLeftRight, mode: 'transfer' },
  { label: 'Withdraw', flow: 'Private → Public', icon: ArrowUpFromLine, mode: 'withdraw' },
  { label: 'Private send', flow: 'Public → Public', icon: Route, mode: 'private-send' },
] as const
const traces = {
  deposit: [
    'The funding address, token and deposit amount are public.',
    'The resulting private balance and future recipients stay shielded.',
  ],
  transfer: [
    'Observers see a relayed proof and commitments.',
    'The sender, recipient and transferred amount stay inside the pool.',
  ],
  withdraw: [
    'The destination address, token and payout amount are public.',
    'The source notes and remaining shielded balance stay private.',
  ],
  'private-send': [
    'The initial deposit and final payouts appear separately.',
    'The pool obscures the direct sender-to-recipient link. Timing can still correlate both legs.',
  ],
  swap: [
    'The external route and pool-level trade can be visible.',
    'Private input ownership and the resulting note stay shielded.',
  ],
}
type Session = ReturnType<typeof newSession>
export function http(session: Session, path: string, body: object) {
  const signed = signRequest(session.key, 'POST', path, body)
  const headers =
    'POST ' +
    API +
    path +
    '\nContent-Type: application/json\nx-hinkal-request-signature: ' +
    signed.header +
    '\n\n'
  return { ...signed, text: headers + pretty(body), copy: headers + signed.raw }
}
export default function Studio({ network, session }: { network: Network; session: Session }) {
  const [mode, choose] = useState<Mode>('deposit')
  const [amount, setAmount] = useState('250')
  const [symbol, select] = useState('USDT')
  const [out, setOut] = useState('USDC')
  const [output, setOutput] = useState('249')
  const [data, setData] = useState('0x')
  const [to, setTo] = useState(session.body.address)
  const [info, setInfo] = useState(shielded)
  const [proofless, toggle] = useState(false)
  const [nonce, setNonce] = useState(() => crypto.randomUUID())
  const [tab, setTab] = useState('HTTP request')
  const [receipt, setReceipt] = useState(false)
  const { tokens } = network
  const token = tokens.find((t) => t.symbol === symbol) ?? tokens[0]
  const other = tokens.filter((t) => t.address !== token.address)
  const target = other.find((t) => t.symbol === out) ?? other[0]
  const recipient = mode === 'transfer' ? info : to
  const invalid = !validAmount(amount, token.decimals)
    ? 'Enter a positive amount with up to ' + token.decimals + ' decimals.'
    : mode === 'transfer' && !/^0x[\da-f]{62,64}(,\d+){4},0x[\da-f]{64}$/i.test(info)
      ? 'Enter the six components returned by getRecipientInfo().'
      : (mode === 'withdraw' || mode === 'private-send') && !isAddress(to)
        ? 'Enter a valid public destination address.'
        : mode === 'swap' &&
            (!target || !validAmount(output, target.decimals) || !/^0x([a-f0-9]{2})+$/i.test(data))
          ? 'Enter the output and Lifi calldata from /get-swap-data.'
          : ''
  const quote =
    mode === 'swap' && target ? { output: target, amount: output, action: 'Lifi', data } : undefined
  const body = invalid
    ? null
    : transaction(mode, session.body.sessionId, nonce, token, amount, recipient, quote)
  const req = body ? http(session, '/' + mode, body) : null
  const units = body ? parseUnits(amount, token.decimals) : 0n
  const args = '56, [token], [amount]'
  const call = {
    deposit: (proofless ? 'prooflessDeposit' : 'deposit') + '(' + args + ')',
    transfer: 'transfer(56, [token], [-amount], recipient, token)',
    withdraw: 'withdraw(56, [token], [-amount], recipient, false, token)',
    'private-send': 'depositAndWithdraw(56, token, [amount], [recipient])',
    swap:
      'swap(56, [token, ' +
      JSON.stringify(target?.address) +
      '], [-amount, ' +
      (body && target && mode === 'swap' ? parseUnits(output, target.decimals) : 0n) +
      'n], ExternalActionId.Lifi, ' +
      JSON.stringify(data) +
      ', token)',
  }[mode]
  const sdk =
    invalid ||
    [
      (mode === 'swap' ? "import { ExternalActionId } from '@hinkal/common'\n" : '') +
        "import { prepareEthersHinkalWithEnclaveSignIn } from '@hinkal/common/providers/prepareEthersHinkal'",
      '',
      '// Supply your ethers Signer on BNB Chain',
      'const hinkal = await prepareEthersHinkalWithEnclaveSignIn(signer, {',
      '  generateProofRemotely: true',
      '})',
      'const token = "' + token.address + '"',
      'const amount = ' + units + 'n',
      ...(mode !== 'deposit' && mode !== 'swap' ? ['const recipient = ' + JSON.stringify(recipient)] : []),
      '',
      'await hinkal.' + call,
    ].join('\n')
  const verified = req && recoverAddress(req.digest, req.signature) === session.key.address
  return (
    <>
      <div className="split">
        <section className="panel form">
          <h2>
            <SlidersHorizontal />
            Transaction setup
          </h2>
          <div className="fields">
            <span className="label">Transaction pattern</span>
            <div className="patterns">
              {patterns.map((p) => (
                <button
                  key={p.mode}
                  aria-pressed={mode === p.mode || (mode === 'swap' && p.mode === 'private-send')}
                  onClick={() => choose(p.mode)}
                >
                  <p.icon />
                  <span>
                    {p.label}
                    <small>{p.flow}</small>
                  </span>
                  <i />
                </button>
              ))}
            </div>
            {(mode === 'private-send' || mode === 'swap') && (
              <label>
                Routing action
                <select value={mode} onChange={(e) => choose(e.target.value as Mode)}>
                  <option value="private-send">Private send · public payout</option>
                  <option value="swap">Swap · shielded balance</option>
                </select>
              </label>
            )}
            <div className="label row">
              <label htmlFor="amt">Amount</label>
              <small>{network.liveTokens ? 'BNB Chain · 56' : 'Token snapshot'}</small>
            </div>
            <div className="amount">
              <input
                id="amt"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <Tokens tokens={tokens} value={token} set={select} />
            </div>
            {mode === 'swap' && target && (
              <>
                <span className="label">Quoted output</span>
                <div className="amount">
                  <input
                    aria-label="Quoted output"
                    value={output}
                    onChange={(e) => setOutput(e.target.value)}
                  />
                  <Tokens tokens={other} value={target} set={setOut} />
                </div>
                <label>
                  Lifi swap data
                  <input value={data} onChange={(e) => setData(e.target.value)} />
                </label>
              </>
            )}
            {mode !== 'deposit' && mode !== 'swap' && (
              <label>
                {mode === 'transfer' ? 'Shielded recipientInfo' : 'Public recipient'}
                <input
                  className="mono"
                  value={recipient}
                  onChange={(e) => (mode === 'transfer' ? setInfo : setTo)(e.target.value)}
                />
                <small className="note">Replace example recipients before using an SDK snippet.</small>
              </label>
            )}
            {mode === 'deposit' && tab === 'TypeScript SDK' && (
              <label className="check">
                <input type="checkbox" checked={proofless} onChange={(e) => toggle(e.target.checked)} />
                Use prooflessDeposit in SDK
              </label>
            )}
            {invalid && <p role="alert">{invalid}</p>}
            <button
              className="primary"
              disabled={!!invalid}
              onClick={() => {
                setNonce(crypto.randomUUID())
                setReceipt(true)
              }}
            >
              <Fingerprint />
              Sign request
              <ChevronRight />
            </button>
            <small className="note">
              <LockKeyhole />
              Local signature only · No funds move
            </small>
          </div>
        </section>
        <Terminal
          title="Execution preview"
          active={tab}
          onTab={setTab}
          tabs={{
            'HTTP request': req ?? { text: invalid },
            'TypeScript SDK': { text: sdk },
            Session: http(session, '/create-session', session.body),
          }}
          footer={
            <>
              <KeyRound />
              secp256k1<span>·</span>
              {short(session.key.address)}
              <span className="end">
                {verified || tab === 'Session' ? (
                  <>
                    <CircleCheck /> Signed
                  </>
                ) : (
                  'Incomplete'
                )}
              </span>
            </>
          }
        />
      </div>
      <section className="panel trace">
        <h2>
          <ScanEye />
          Privacy comparison
        </h2>
        <div className="cols">
          {traces[mode].map((t, i) => (
            <div key={t}>
              <h3>
                {i ? (
                  <>
                    <ShieldCheck />
                    Shielded private state
                  </>
                ) : (
                  <>
                    <Globe2 />
                    BscScan public trace
                  </>
                )}
              </h3>
              <p>{t}</p>
            </div>
          ))}
        </div>
      </section>
      {receipt && req && (
        <Dialog title="Signed request" close={() => setReceipt(false)}>
          <p className="good">
            <ShieldCheck />
            {verified ? 'Signature verified locally' : 'Verification failed'}
          </p>
          <p>
            {amount} {token.symbol} · POST /{mode} · BNB Chain
          </p>
          <label>Recovered signer</label>
          <code>{recoverAddress(req.digest, req.signature)}</code>
          <label>x-hinkal-request-signature</label>
          <code>{req.header}</code>
          <p>
            A fresh nonce and the exact compact JSON body are signed with the in-memory session key. This
            preview has not been submitted.
          </p>
          <CopyButton value={req.copy} label="Copy signed HTTP request" />
        </Dialog>
      )}
    </>
  )
}
