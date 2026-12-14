# stellar-canary-terminal

[![CI](https://github.com/stellar-canary/stellar-canary-terminal/actions/workflows/ci.yml/badge.svg)](https://github.com/stellar-canary/stellar-canary-terminal/actions/workflows/ci.yml)

Security Operations Terminal dashboard for **Stellar Canary**, built with React 18, TypeScript, Vite, and Tailwind CSS v4.

---

## Features

- **Mainnet & Testnet Switcher:** Inspect live Circle/UltraStellar/Aquarius/Stronghold issuers on Mainnet or switch to Testnet for live-fire testing.
- **5-Second Live Heartbeat & Ledger Counter:** Subscribes to `/api/stream` (SSE) for instant updates on every Watchtower tick, alert, and Ejector Seat execution.
- **Public Asset Trust Registry:** Displays Trust Score & Grade (`A+`–`F`), native Stellar protocol flag pills (`CLAWBACK`, `REVOCABLE`, `IMMUTABLE`, `MUTABLE`), multisig signer quorum, `stellar.toml` SHA-256 verification status, circulating supply, and an inline **Track Asset (`CODE:ISSUER`)** form.
- **Asset Inspector Modal:** Full breakdown of score deductions, individual signers & weights, thresholds (`low/med/high`), SDEX XLM bid depth, Trust Score timeline chart, historical snapshots table, and Stellar Expert explorer links.
- **Non-Custodial Ejector Seat Console:** Configure exit asset (`USDC` / `XLM`), max amount, min output slippage floor, trigger bitmask checkboxes, and severity threshold; inspect/copy the generated unsigned Stellar XDR, sign & submit SDEX escape, SAC `approve`, or Soroban `arm_seat` transactions directly via Freighter; disarm or manually eject at any time.
- **Canary Drill & Testnet Live-Fire Lab:**
  - *Instant Drill:* Simulate any red-flag event on any watched asset.
  - *Real Testnet Live-Fire:* Spin up a Friendbot-funded issuer & holder, arm a seat on `CNRY`, broadcast real on-chain `setOptions` / `payment` mutations, and view the resulting Stellar Expert `txHash`.

---

## Project Structure

| File | Purpose |
|---|---|
| [`src/App.tsx`](./src/App.tsx) | Top-level state, direct SSE event patching, Freighter wallet connect, and layout |
| [`src/api.ts`](./src/api.ts) | Typed REST client for `stellar-canary-watchtower` (supports `VITE_API_BASE_URL`) |
| [`src/wallet.ts`](./src/wallet.ts) | Freighter v2/v3 & legacy wallet adapter (`connectFreighterWallet`, `signTransactionWithFreighter`) |
| [`src/types.ts`](./src/types.ts) | Frontend TypeScript models & trigger bitmask constants |
| [`src/components/HeaderBar.tsx`](./src/components/HeaderBar.tsx) | Network switcher, 5s heartbeat, ledger badge, wallet input |
| [`src/components/AssetTable.tsx`](./src/components/AssetTable.tsx) | Live Asset Trust Registry & Track Asset form |
| [`src/components/AssetInspector.tsx`](./src/components/AssetInspector.tsx) | Detailed issuer telemetry modal |
| [`src/components/EjectorSeatPanel.tsx`](./src/components/EjectorSeatPanel.tsx) | Ejector Seat arming form, XDR copy, and seat status cards |
| [`src/components/AlertAndDrillPanel.tsx`](./src/components/AlertAndDrillPanel.tsx) | Red-flag alert feed, Instant Drill, and Real Testnet Live-Fire controls |

---

## Commands

```bash
cp .env.example .env
npm install
npm run dev     # starts Vite dev server on http://localhost:5173 (proxies /api -> http://localhost:4001)
npm run build   # type-checks (tsc -b) and builds production bundle to dist/
npm test        # runs unit tests for the Freighter wallet adapter
npm run preview # previews production build
```

Make sure `stellar-canary-watchtower` is running on port `4001` (or set `VITE_API_BASE_URL` in `.env` for production builds).

---

## UI Walkthrough

1. **Top Header Bar:** Switch between `Mainnet` and `Testnet`, monitor the 5-second live countdown & latest Stellar ledger number, and connect Freighter (or paste any `G...` Stellar address).
2. **Stats Ribbon & Asset Trust Registry:** View every watched asset's Trust Score (`0–100`, `A+`–`F`), protocol flag pills (`CLAWBACK`, `REVOCABLE`, `IMMUTABLE`, `MUTABLE`), multisig quorum, `stellar.toml` SHA-256 hash, and circulating supply. Click the eye icon to open the **Asset Inspector** modal.
3. **Ejector Seat Console (Bottom Left):** Choose a watched asset, exit target (`XLM` or `USDC`), max amount, slippage floor, trigger bitmask, and minimum severity. Arming generates a real unsigned Stellar `pathPaymentStrictSend` XDR you can copy or inspect.
4. **Canary Drill & Testnet Live-Fire Lab (Bottom Right):** Test automated detection & seat execution either via **Instant Drill** (any asset) or **Real Testnet Live-Fire** (Friendbot-funded issuer & holder executing real on-chain Testnet transactions).

---

## Troubleshooting

| Symptom | Cause & Fix |
|---|---|
| `LIVE` badge shows `POLL` / red | `stellar-canary-watchtower` is not running on port `4001`. Start it with `npm run dev` in `stellar-canary-watchtower`. |
| Freighter button shows fallback notice | Freighter browser extension is not installed or unlocked. Paste any `G...` public key directly, or launch the **Testnet Sandbox** to auto-populate a funded Testnet holder key. |
| Asset shows `Polling...` or `Unverified` | Horizon Mainnet/Testnet may be experiencing latency (9s request timeout) or the issuer has no `home_domain` / `stellar.toml`. |
| Port `5173` already in use | Run `npx vite --port 5174` or stop the conflicting process. |

---

## Contributing & License

Contributions are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md). Run `npm run build && npm test` before submitting a PR.

Licensed under the [MIT License](./LICENSE).
