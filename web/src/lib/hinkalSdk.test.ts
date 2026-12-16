import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { test, expect } from 'vitest'
import { Wallet, id } from 'ethers'
import { hierarchy } from './hinkalClient'

test('real Node SDK exports and Poseidon browser derivation agree', async () => {
  const require = createRequire(import.meta.url)
  const { Hinkal } = require('@hinkal/common')
  const { prepareEthersHinkalWithEnclaveSignIn } = require('@hinkal/common/providers/prepareEthersHinkal')
  expect(prepareEthersHinkalWithEnclaveSignIn).toBeTypeOf('function')
  // Initialize the SDK crypto backend without opening a session or fetching a Merkle tree.
  const base = dirname(require.resolve('@hinkal/common'))
  await require(join(base, 'common/src/crypto/preProcessing.cjs')).preProcessing()
  const sdk = new Hinkal({ disableCaching: true, disableMerkleTreeUpdates: true })
  try {
    for (const name of ['prooflessDeposit', 'deposit', 'transfer', 'withdraw', 'depositAndWithdraw', 'swap'])
      expect(sdk[name]).toBeTypeOf('function')
    const demo = new Wallet(id('HinkalDesk / demonstration only / 56'))
    sdk.initUserKeysWithSignature(demo.signMessageSync('HinkalDesk · demonstration root'))
    expect(sdk.getNullifyingKey()).toEqual(hierarchy().nullifyingKey)
  } finally {
    sdk.destroy()
  }
}, 30000)
