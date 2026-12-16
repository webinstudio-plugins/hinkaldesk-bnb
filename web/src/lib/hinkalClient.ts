import {
  Wallet,
  sha256,
  toUtf8Bytes,
  parseUnits,
  keccak256,
  verifyMessage,
  id,
  isAddress,
  toBeHex,
} from 'ethers'
import { poseidon1 } from 'poseidon-lite/poseidon1'
import { poseidon2 } from 'poseidon-lite/poseidon2'
import snapshot from './tokens.json'

export const API = 'https://api.hinkal.io'
export const CHAIN = 56
export const contracts = {
  Core: '0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4',
  Helper: '0x22EC8949E47795E01A8e42D60f7681075071fD95',
  Wallet: '0xb34e79F356aBd059DF1B1ef0A136Db65f6659e49',
  Wrapper: '0x0fAb8C78cC588D2dc2B96971685747FC980c08fb',
} as const
export const names = Object.keys(contracts) as (keyof typeof contracts)[]
export type Token = (typeof snapshot)[number]
export interface Network {
  block?: number
  checks: boolean[]
  chains: { chainId: number; name: string }[]
  tokens: Token[]
  liveTokens: boolean
  digest?: string
  registry?: boolean
}
export const initial: Network = { checks: [], chains: [], tokens: snapshot, liveTokens: false }

async function read(url: string, data?: object) {
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
      ...(data && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    })
    if (res.ok && res.headers.get('content-type')?.includes('json')) return await res.json()
  } catch {
    /* Independent source failures must not discard other results. */
  }
}
async function rpc(method: string, params: unknown[] = []) {
  return (await read('https://bsc-dataseed.binance.org', { jsonrpc: '2.0', id: 1, method, params }))?.result
}

export async function telemetry(): Promise<Network> {
  const nonce = crypto.randomUUID()
  const attestation = read(API + '/attestation?nonce=' + nonce)
  const proxy = await read('/api/hinkal-live')
  const chain = proxy?.ok && proxy.onchainBsc?.chainId === CHAIN && proxy.onchainBsc
  const [chains, raw, registry, block, checks, att] = await Promise.all([
    proxy?.chains?.length ? proxy.chains : read(API + '/supported-chains').then((r) => r?.chains),
    proxy?.bscTokens?.length
      ? proxy.bscTokens
      : read(API + '/supported-tokens?chainId=56').then((r) => r?.tokens?.[56] ?? r?.tokens ?? r?.data ?? r),
    proxy?.bscContractAddresses ?? read(API + '/contract-addresses').then((r) => r?.addresses?.[56]),
    chain?.blockNumber || rpc('eth_blockNumber').then(Number),
    chain
      ? names.map((name) => chain['hinkal' + name + 'Verified'] === true)
      : Promise.all(
          names.map(async (name) =>
            /^0x([a-f0-9]{2})+$/i.test(await rpc('eth_getCode', [contracts[name], 'latest'])),
          ),
        ),
    attestation,
  ])
  const tokens: Token[] = Array.isArray(raw)
    ? raw
        .filter(Boolean)
        .map((t) => ({ ...t, address: t.erc20TokenAddress ?? t.address }))
        .filter(
          (t) =>
            Number(t.chainId ?? 56) === 56 &&
            isAddress(t.address) &&
            typeof t.symbol === 'string' &&
            Number.isInteger(t.decimals) &&
            t.decimals >= 0 &&
            t.decimals <= 80,
        )
    : []
  return {
    chains: Array.isArray(chains) ? chains : [],
    tokens: tokens.length ? tokens : snapshot,
    liveTokens: !!tokens.length,
    block: Number.isSafeInteger(block) && block > 0 ? block : undefined,
    checks,
    registry:
      registry &&
      registry.hinkalAddress === contracts.Core &&
      registry.hinkalHelperAddress === contracts.Helper,
    digest: att?.nonce === nonce ? att.imageDigest : undefined,
  }
}

export function newSession() {
  const key = Wallet.createRandom()
  const owner = Wallet.createRandom()
  const clientPublicKey = key.signingKey.compressedPublicKey.slice(2)
  const sessionId = crypto.randomUUID()
  const message =
    'Authorize Hinkal session\nSession ID: ' +
    sessionId +
    '\nPublic Key: ' +
    clientPublicKey +
    '\nThis signature can also be used to submit transactions.'
  const body = {
    signature: owner.signMessageSync(message),
    address: owner.address,
    sessionId,
    nonce: crypto.randomUUID(),
    clientPublicKey,
    useEIP712: false,
  }
  return { key, body, message }
}
export function signRequest(
  key: ReturnType<typeof Wallet.createRandom>,
  method: 'POST' | 'GET',
  path: string,
  data: object | string,
) {
  const raw = typeof data === 'string' ? data : JSON.stringify(data)
  const message = path === '/create-session' ? raw : method + ' ' + path + '\n' + raw
  const digest = sha256(toUtf8Bytes(message))
  const signature = key.signingKey.sign(digest)
  const header = signature.r.slice(2) + signature.s.slice(2)
  return { raw, header, digest, signature }
}

export type Mode = 'deposit' | 'transfer' | 'withdraw' | 'private-send' | 'swap'
export function transaction(
  mode: Mode,
  sessionId: string,
  nonce: string,
  token: Token,
  amount: string,
  recipient: string,
  quote?: { output: Token; amount: string; action: string; data: string },
) {
  const base = { sessionId, nonce, chainId: CHAIN }
  const units = parseUnits(amount, token.decimals).toString()
  const address = token.address
  if (mode === 'private-send')
    return { ...base, tokenAddress: address, recipients: [{ address: recipient, amount: units }] }
  if (mode === 'swap') {
    if (!quote) throw Error('Swap requires quote data')
    return {
      ...base,
      tokenAddresses: [address, quote.output.address],
      amounts: ['-' + units, parseUnits(quote.amount, quote.output.decimals).toString()],
      externalActionId: quote.action,
      swapData: quote.data,
      feeToken: address,
    }
  }
  const asset = { ...base, tokenAddresses: [address], amounts: [units] }
  return mode === 'deposit' ? asset : { ...asset, recipientAddress: recipient, feeToken: address }
}

export function validAmount(value: string, decimals = 18) {
  return (
    /^\d{1,60}(\.\d+)?$/.test(value) && (value.split('.')[1]?.length ?? 0) <= decimals && /[1-9]/.test(value)
  )
}
export function policy(amount: string, symbol: string, cap: string, allowed: string[]) {
  if (!allowed.includes(symbol)) return 'Token outside allowlist'
  if (!validAmount(cap) || !validAmount(amount)) return 'Enter a positive amount and cap'
  if (parseUnits(amount, 18) > parseUnits(cap, 18)) return 'Per-transaction cap exceeded'
  return null
}

// App-level, reproducible demo credentials. Never derive these from a user's wallet.
const demoOwner = new Wallet(id('HinkalDesk / demonstration only / 56'))
export const issuer = demoOwner.address
export function hierarchy() {
  const rootSignature = demoOwner.signMessageSync('HinkalDesk · demonstration root')
  const spendingKey = toBeHex(poseidon2([1, rootSignature]))
  const nullifyingKey = toBeHex(poseidon1([rootSignature]) % 2n ** 250n)
  const viewingKeySeed = keccak256(nullifyingKey)
  return { spendingFingerprint: id(spendingKey), nullifyingKey, viewingKeySeed }
}
export interface Scope {
  from: string
  until: string
  counterparty: string
}
export const ledger = [
  { date: '2026-12-03', counterparty: 'Kyoto Supply', amount: '250 USDT' },
  { date: '2026-12-12', counterparty: 'Kyoto Supply', amount: '180 USDC' },
  { date: '2026-12-08', counterparty: 'Aoi Labs', amount: '420 USDT' },
  { date: '2026-11-21', counterparty: 'Aoi Labs', amount: '150 USDC' },
]
export function disclose(scope: Scope) {
  const viewingKey = id(hierarchy().viewingKeySeed + JSON.stringify(scope))
  const records = ledger.filter(
    (r) => r.date >= scope.from && r.date <= scope.until && r.counterparty === scope.counterparty,
  )
  const proof = id(viewingKey + JSON.stringify(records))
  const data = {
    chainId: CHAIN,
    scope: { ...scope },
    viewingKey,
    records: records.map((r) => ({ ...r })),
    proof,
  }
  return { data, signature: demoOwner.signMessageSync(JSON.stringify(data)) }
}
export function verify(bundle: ReturnType<typeof disclose>) {
  try {
    const { data, signature } = bundle
    const { scope, records, proof, viewingKey } = data
    return (
      verifyMessage(JSON.stringify(data), signature) === issuer &&
      data.chainId === CHAIN &&
      proof === id(viewingKey + JSON.stringify(records)) &&
      records.every(
        (r) => r.date >= scope.from && r.date <= scope.until && r.counterparty === scope.counterparty,
      )
    )
  } catch {
    return false
  }
}
