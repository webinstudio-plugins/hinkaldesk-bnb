# HinkalDesk BNB — Institutional Shielded Settlement, Selective Disclosure & `@hinkal/mcp` AI-Agent Desk on BNB Chain

> Built for the **BNB Privacy Hackathon — Hinkal Track ("Private Transactions on BNB Chain")**.
> Integrates **`@hinkal/common@0.4.1`**, **`@hinkal/mcp@0.0.8`**, live **`https://api.hinkal.io`** enclave endpoints, and live **BNB Chain Mainnet (`56`)** Hinkal contracts (`Hinkal.sol`, `HinkalHelper.sol`, `HinkalWallet.sol`, `HinkalWrapper.sol`).

## Live Links
- **Live App:** https://hinkaldesk-bnb.pages.dev
- **GitHub Repository:** https://github.com/webinstudio-plugins/hinkaldesk-bnb
- **Pitch Video (1080p):** https://youtu.be/hgALjXxPJ2I
- **X Announcement:** https://x.com/webinstudio/status/2133145833281593436
- **HackQuest Project:** https://www.hackquest.io/projects/HinkalDesk-BNB

---

## 1. User Problem
Institutional treasuries, OTC desks, B2B vendors, and autonomous AI payment agents operating on BNB Chain leak sensitive commercial intelligence on every transaction — exposing counterparty identities, payment amounts, swap alpha, and treasury balances in public block explorers.

**HinkalDesk BNB** provides a focused BNB Chain (`56`) institutional clearing and AI-agent settlement workbench covering:
1. **All 4 Hinkal Private Transaction Patterns:**
   - **Public -> Private (`deposit` / `prooflessDeposit` / `depositForOther`):** Shield live BNB Chain tokens (BNB, WBNB, USDT, USDC) into Hinkal's BabyJubJub / Poseidon UTXO pool.
   - **Private -> Private (`transfer`):** Settle invoices between shielded `recipientInfo` endpoints with zero on-chain sender, recipient, or amount linkage.
   - **Private -> Public (`withdraw`):** Unshield to exchange or vendor addresses with optional viewing-key selective disclosure.
   - **Public -> Public with Private Routing (`private-send` / `swap`):** Break on-chain treasury linkability for merchant checkout and DeFi swaps.
2. **Real Ephemeral Session Signing (`x-hinkal-request-signature`) & Live `api.hinkal.io` Discovery:**
   - Live Cloudflare Pages Function `/api/hinkal-live` queries `https://api.hinkal.io/supported-chains`, `GET /supported-tokens?chainId=56`, `GET /contract-addresses`, and live BSC Mainnet (`56`) RPC bytecode verification.
   - Client-side ephemeral `secp256k1` signing constructs exact Hinkal `"<METHOD> <routePath>\n<body>"` enclave request signatures alongside copy-ready `@hinkal/common` TypeScript snippets (`prepareEthersHinkalWithEnclaveSignIn`).
3. **`@hinkal/mcp` AI-Agent Private Settlement Guardrails:**
   - Interactive policy guardrail simulator & turnkey `npx -y @hinkal/mcp@latest` MCP configuration (`mcp/hinkal-bnb-agent-config.json`) enforcing per-transaction spending caps and allowlisted BSC assets before dispatching `private_transfer` or `private_send`.
4. **Scoped Viewing-Key Selective Disclosure:**
   - Generates time-bounded, auditor-verifiable settlement disclosure bundles derived from the viewing key (`keccak256(nullifyingKey)`) while keeping the BabyJubJub spending key 100% isolated.

## 2. Live BNB Chain Mainnet (`56`) Contracts Verified
- `Hinkal.sol`: `0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4`
- `HinkalHelper.sol`: `0x22EC8949E47795E01A8e42D60f7681075071fD95`
- `HinkalWallet.sol`: `0xb34e79F356aBd059DF1B1ef0A136Db65f6659e49`
- `HinkalWrapper.sol`: `0x0fAb8C78cC588D2dc2B96971685747FC980c08fb`

## 3. Reproducible Setup & Verification
```bash
cd web
npm install
npm test
npm run build
```

## License
MIT
