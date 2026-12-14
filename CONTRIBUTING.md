# Contributing to `stellar-canary-terminal`

Thank you for contributing to **Stellar Canary**!

## Ecosystem Repositories
- [`stellar-canary-contracts`](https://github.com/stellar-canary/stellar-canary-contracts) — Soroban `EjectorSeat` smart contract
- [`stellar-canary-watchtower`](https://github.com/stellar-canary/stellar-canary-watchtower) — 5-second Horizon Watchtower & Soroban relayer
- [`stellar-canary-terminal`](https://github.com/stellar-canary/stellar-canary-terminal) — React Security Operations Terminal UI (this repo)

## Local Setup
```bash
cp .env.example .env
npm install
npm run dev
```

## Verification Before Opening a PR
```bash
npm run build
npm test
```

## Conventions
- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`).
- Keep Freighter wallet logic isolated in [`src/wallet.ts`](./src/wallet.ts) so it stays unit-testable without a browser DOM.
