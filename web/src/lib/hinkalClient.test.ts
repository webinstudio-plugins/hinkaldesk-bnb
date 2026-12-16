import { test, expect } from 'vitest'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { readFileSync } from 'node:fs'
import { verifyMessage, recoverAddress, sha256, toUtf8Bytes, keccak256 } from 'ethers'
import {
  CHAIN,
  contracts,
  newSession,
  signRequest,
  initial,
  transaction,
  policy,
  verify,
  disclose,
  hierarchy,
} from './hinkalClient'

test('installed Hinkal packages match the expected versions', () => {
  const require = createRequire(import.meta.url)
  for (const [name, version] of Object.entries({ '@hinkal/common': '0.4.1', '@hinkal/mcp': '0.0.8' })) {
    const meta = JSON.parse(readFileSync(join(dirname(require.resolve(name)), 'package.json'), 'utf8'))
    expect(meta).toMatchObject({ name, version })
  }
})
test('recover the signer from the compact signature and independent SHA-256 request binding', () => {
  const s = newSession()
  expect(verifyMessage(s.message, s.body.signature)).toBe(s.body.address)
  expect(s.body.clientPublicKey).toHaveLength(66)
  for (const [method, path, data] of [
    ['POST', '/deposit', { chainId: 56 }],
    ['GET', '/balances', 'chainId=56'],
    ['POST', '/create-session', s.body],
  ] as const) {
    const { header, signature } = signRequest(s.key, method, path, data)
    const raw = typeof data === 'string' ? data : JSON.stringify(data)
    const hash = sha256(toUtf8Bytes(path === '/create-session' ? raw : method + ' ' + path + '\n' + raw))
    expect(header).toMatch(/^[a-f0-9]{128}$/)
    expect(
      recoverAddress(hash, {
        r: '0x' + header.slice(0, 64),
        s: '0x' + header.slice(64),
        yParity: signature.yParity,
      }),
    ).toBe(s.key.address)
  }
})
test('BNB patterns use exact token units, recipients and relay fees', () => {
  const [a, b] = initial.tokens
  const args = ['session', 'nonce', a, '1.23', 'recipientInfo'] as const
  const base = { chainId: 56, sessionId: 'session', nonce: 'nonce' }
  const units = '1230000000000000000'
  const asset = { ...base, tokenAddresses: [a.address], amounts: [units] }
  expect(transaction('deposit', ...args)).toEqual(asset)
  for (const mode of ['transfer', 'withdraw'] as const)
    expect(transaction(mode, ...args)).toEqual({
      ...asset,
      feeToken: a.address,
      recipientAddress: 'recipientInfo',
    })
  expect(transaction('private-send', ...args)).toEqual({
    ...base,
    tokenAddress: a.address,
    recipients: [{ address: 'recipientInfo', amount: units }],
  })
  expect(transaction('swap', ...args, { output: b, amount: '1', action: 'Lifi', data: '0xab' })).toEqual({
    ...base,
    tokenAddresses: [a.address, b.address],
    amounts: ['-' + units, '1000000000000000000'],
    feeToken: a.address,
    externalActionId: 'Lifi',
    swapData: '0xab',
  })
})
test('agent policy rejects excess, unsupported assets and unsafe values', () => {
  expect(policy('250', 'USDT', '250', ['USDT'])).toBeNull()
  expect(policy('250.000000000000000001', 'USDT', '250', ['USDT'])).toMatch(/cap/)
  expect(policy('1', 'BNB', '250', ['USDT'])).toMatch(/allowlist/)
  expect(policy('-1', 'USDT', '250', ['USDT'])).toBeTruthy()
})
test('auditor receives only scoped records and detects proof or scope edits', () => {
  const scope = { counterparty: 'Kyoto Supply', from: '2026-12-01', until: '2026-12-08' }
  const b = disclose(scope)
  expect(verify(b)).toBe(true)
  expect(b.data.records).toHaveLength(1)
  const keys = hierarchy()
  expect(keys.viewingKeySeed).toBe(keccak256(keys.nullifyingKey))
  for (const secret of Object.values(keys)) expect(JSON.stringify(b)).not.toContain(secret)
  expect(disclose({ ...scope, until: '2026-12-16' }).data.viewingKey).not.toEqual(b.data.viewingKey)
  const altered = structuredClone(b)
  altered.data.records[0].amount = '750 USDT'
  expect(verify(altered)).toBe(false)
  expect(verify({ ...b, data: { ...b.data, scope: { ...scope, from: '2020-01-01' } } })).toBe(false)
})
test('official BSC mainnet registry', () => {
  expect(CHAIN).toBe(56)
  expect(contracts).toEqual({
    Core: '0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4',
    Helper: '0x22EC8949E47795E01A8e42D60f7681075071fD95',
    Wallet: '0xb34e79F356aBd059DF1B1ef0A136Db65f6659e49',
    Wrapper: '0x0fAb8C78cC588D2dc2B96971685747FC980c08fb',
  })
})
