# TreasuryOS

**Treasury intelligence and KeeperHub-managed execution on Sepolia.**

TreasuryOS gives operators a concise view of an onchain treasury: balances, allocations, risk signals, stress scenarios, and the proof record behind a completed managed execution. Public addresses are analysis-only. The managed execution flow uses KeeperHub; a visitor never connects or signs with a personal wallet.

> Built for the KeeperHub hackathon. Current execution scope: Sepolia, Uniswap V3, ETH ↔ USDC.

## Screenshots

> Add product screenshots here before submission.

| Portfolio overview | Managed execution | Proof trail |
| --- | --- | --- |
| `docs/screenshots/portfolio.png` | `docs/screenshots/execution.png` | `docs/screenshots/proofs.png` |

## What it does

- Scan an Ethereum treasury address and generate a current risk report.
- Review balances, allocations, concentration, liquidity, counterparty, and stress risk.
- Generate a constrained execution plan from the latest report.
- Approve and simulate the plan before it can be sent to KeeperHub.
- Submit the approved, simulated plan through the managed execution account.
- Preserve the report, simulation, execution, KeeperHub audit data, and attestation in a proof trail.

## Execution flow

```text
Scan treasury
    ↓
Assess risk
    ↓
Generate plan
    ↓
Approve plan
    ↓
Simulate with KeeperHub
    ↓
Submit managed execution
    ↓
Record proof and attestation
```

The API enforces the important lifecycle checks before execution: the plan must exist, belong to the requested treasury, be approved, and have a successful simulation result. A failed or missing simulation cannot be submitted.

## KeeperHub integration

KeeperHub is the execution layer for the managed flow.

1. TreasuryOS generates a deterministic execution plan from the risk report.
2. The plan is simulated through the KeeperHub-compatible execution flow.
3. An approved plan with a successful simulation is submitted server-side through KeeperHub.
4. TreasuryOS polls execution status, stores the transaction outcome, and creates the linked proof/attestation records.

The current prototype supports a deliberately narrow execution scope:

| Area | Current scope |
| --- | --- |
| Network | Ethereum Sepolia |
| Protocol | Uniswap V3 |
| Pairs | ETH ↔ USDC |
| Execution | KeeperHub-managed account |
| Public wallet behavior | Read-only analysis |

## Product routes

| Route | Purpose |
| --- | --- |
| `/` | Scan a treasury address and start a session. |
| `/overview` | Portfolio summary, risk drivers, and stress simulation. |
| `/positions` | Detected wallet and supported protocol positions. |
| `/execution` | Generate, approve, simulate, and submit a managed plan. |
| `/proof-trail` | Inspect completed execution records and linked proof data. |
| `/proof-attestation` | Browse onchain attestation records. |
| `/how-it-works` | Scope, workflow, and verification model. |

## Local setup

### Requirements

- Node.js 22.x
- npm 10+
- PostgreSQL database reachable from the app
- A Sepolia RPC URL
- A KeeperHub API key for managed simulation and execution

### Install

```bash
git clone https://github.com/pk1427/treasuryos-keeperhub-agent.git
cd treasuryos-keeperhub-agent
npm install
```

### Configure environment variables

Create `apps/web/.env.local`:

```bash
DATABASE_URL=
SEPOLIA_RPC_URL=
KEEPERHUB_API_KEY=

# Optional overrides
KEEPERHUB_API_URL=https://app.keeperhub.com
NEXT_PUBLIC_CHAIN=sepolia
UNISWAP_SWAP_ROUTER_ADDRESS=0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E
UNISWAP_SWAP_POOL_FEE=3000
```

`OPENAI_API_KEY` is optional and is only used by the legacy recommendation explanation service; it is not required for the portfolio, planning, KeeperHub execution, or proof flows.

### Database

Generate and apply the Drizzle schema before using persisted plans, execution history, or attestations:

```bash
npm run db:generate
npm run db:migrate
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm run lint
npm run build
```

Both commands pass in the current submission branch.

## Architecture

```text
apps/web
├── app/                 # Next.js routes, pages, and route handlers
├── components/          # Portfolio, execution, and proof UI
├── lib/
│   ├── ai/              # Plan generation and simulation helpers
│   ├── execution/       # Plan adapters and execution lifecycle helpers
│   └── keeperhub/       # KeeperHub API client
└── server/              # Repositories and treasury services

packages/
├── attestation/         # Attestation primitives
├── indexer/             # Treasury and chain data indexing
├── risk-engine/         # Risk scoring and stress analysis
├── shared/              # Shared report and domain types
└── simulator/           # Simulation utilities
```

## Limitations

This is a hackathon prototype and not production custody infrastructure.

- Execution scope is intentionally limited to Sepolia ETH/USDC swaps on Uniswap V3.
- Risk outputs and quotes are decision support, not financial advice or guarantees of execution outcome.
- Network prices, liquidity, gas, and final swap outcomes can differ from simulations.
- Production deployment requires robust organization authorization, key management, monitoring, rate limiting, and an independent security review.

## License

MIT
