# Security Policy

## Scope
`stellar-canary-terminal` is a non-custodial React dashboard. It never handles raw secret keys; all user transactions are signed in the browser via Freighter (`src/wallet.ts`) and submitted via `stellar-canary-watchtower`.

## Reporting a Vulnerability
Please **do not** open a public GitHub issue for security vulnerabilities.
Use GitHub Private Vulnerability Reporting or email maintainers with reproduction steps and impact assessment.
