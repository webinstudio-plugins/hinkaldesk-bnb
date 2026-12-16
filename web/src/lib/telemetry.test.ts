import { test, expect, vi, afterEach } from 'vitest'
import { API, telemetry, contracts, initial } from './hinkalClient'

const chains = [{ chainId: 56, name: 'BNB Chain' }]
const registry = { hinkalAddress: contracts.Core, hinkalHelperAddress: contracts.Helper }
const asset = { ...initial.tokens[3], chainId: 56, erc20TokenAddress: initial.tokens[3].address }
const tokens = { tokens: { 56: [asset] } }
afterEach(() => vi.unstubAllGlobals())

test('repairs the Pages proxy empty token array with the live chain-keyed response', async () => {
  const fetcher = vi.fn(async (url: string) => {
    if (url === '/api/hinkal-live')
      return Response.json({
        ok: true,
        chains,
        bscTokens: [],
        bscContractAddresses: registry,
        onchainBsc: {
          chainId: 56,
          blockNumber: 123,
          hinkalCoreVerified: true,
          hinkalHelperVerified: true,
          hinkalWalletVerified: false,
          hinkalWrapperVerified: true,
        },
      })
    if (url === API + '/supported-tokens?chainId=56') return Response.json(tokens)
    return Response.json({ nonce: 'stale', imageDigest: 'untrusted' })
  })
  vi.stubGlobal('fetch', fetcher)
  const result = await telemetry()
  expect(result).toMatchObject({
    block: 123,
    checks: [true, true, false, true],
    registry: true,
    liveTokens: true,
    chains,
  })
  expect(result.tokens.map((t) => t.symbol)).toEqual(['USDT'])
  expect(result.digest).toBeUndefined()
  expect(fetcher).toHaveBeenCalledTimes(3)
})

test('direct fallback reads BSC code independently and never confirms empty code or RPC errors', async () => {
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    if (url === '/api/hinkal-live') return new Response('<html></html>')
    if (url === API + '/supported-chains') return Response.json({ chains })
    if (url === API + '/contract-addresses') return Response.json({ addresses: { 56: registry } })
    if (url === API + '/supported-tokens?chainId=56') return Response.json(tokens)
    if (url.startsWith(API + '/attestation?'))
      return Response.json({ nonce: new URL(url).searchParams.get('nonce'), imageDigest: 'image' })
    if (url !== 'https://bsc-dataseed.binance.org') throw Error('Unexpected service')
    const { method, params } = JSON.parse(String(options.body))
    if (method === 'eth_blockNumber') return Response.json({ result: '0x100' })
    if (params[0] === contracts.Helper) throw Error('RPC timeout')
    return Response.json({ result: params[0] === contracts.Core ? '0x' : '0xabcd' })
  })
  expect(await telemetry()).toMatchObject({
    block: 256,
    checks: [false, false, true, true],
    registry: true,
    liveTokens: true,
    chains,
    digest: 'image',
  })
})
