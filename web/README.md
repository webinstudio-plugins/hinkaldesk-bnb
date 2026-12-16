# HinkalDesk BNB

A BNB Chain 56 workbench for building signed Hinkal API requests, testing MCP policy and demonstrating selective disclosure. Use Node 24 with npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Publish `dist/` from the `web/` project root on Cloudflare Pages with the existing `functions/` directory. Vite development and preview use direct public reads when the function is unavailable. Fonts are self-hosted Google Fonts with license files in `public/fonts`.

## Data and signing

* Telemetry polls while the tab is visible. The API currently nests tokens under `tokens["56"]`, so an empty proxy list triggers a direct fetch. The bundled fallback in `src/lib/tokens.json` is a snapshot from 2026-12-16. Contract badges indicate nonempty code only. Enclave telemetry shows a nonce-matched response without verifying the JWT or hardware.
* The studio generates a fresh demo wallet and an ephemeral session key in memory. It never submits settlement requests. The request display formats JSON for readability. Copy uses the compact signed bytes. The session body is authorized with an EIP-191 signature. Hinkal’s [authentication scheme](https://hinkal.io/docs/hinkal-api-description-authentication) binds subsequent compact signatures to the method, route and payload. [Session creation](https://hinkal.io/docs/hinkal-api-api-reference-create-session) signs the raw body alone.
* Treat all prefilled addresses as examples. Never fund a demo address. Before running SDK examples, provide your own signer, verify recipients, obtain a current quote and check allowances, access, fees and balances. Swap uses [Hinkal's swap format](https://hinkal.io/docs/hinkal-api-api-reference-swap) with user-supplied Lifi calldata.
* The policy tester builds tools/call requests for @hinkal/mcp 0.0.8 without starting a wallet or sending payments from the browser. The copied config tracks latest as requested. Review the package version and enforce policy in the MCP host before using real funds.
* The disclosure example signs filtered fixture records with a reproducible demo identity. Its scoped viewing key and digest are application-specific. Anyone with the source can reproduce the issuer. Do not use these packages as independent evidence of settlement. Production verification needs a trusted issuer, protected signing infrastructure and evidence of the underlying transaction.
* SDK integration tests use the Node entry point and its version-specific crypto initialization. Browser code imports ethers and two Poseidon helpers only. No SDK Node polyfills are required.
