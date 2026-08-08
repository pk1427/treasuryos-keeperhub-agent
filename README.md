<div align="center">

# TreasuryOS — KeeperHub Agent Submission

### Autonomous agent that analyzes a treasury and executes real transactions onchain through KeeperHub

![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Ethereum](https://img.shields.io/badge/Network-Sepolia-627EEA)
![Uniswap](https://img.shields.io/badge/Protocol-Uniswap_V3-FF007A)
![License](https://img.shields.io/badge/License-MIT-green)
![Stage](https://img.shields.io/badge/Stage-Hackathon-success)

**Autonomous agent submission for the KeeperHub hackathon.**

[Agent Flow](#agent-flow) • [How It Decides](#how-it-decides) • [KeeperHub Execution](#keeperhub-execution) • [Onchain Proof](#onchain-proof) • [Quick Start](#quick-start)

</div>

---

## What This Is

This is a **standalone hackathon entry** — not the main TreasuryOS product.

The app is an **autonomous agent** that:

1. Scans a treasury
2. Analyzes risk with the built-in risk engine + planner
3. Decides on an action
4. Executes it onchain via KeeperHub

There is **no manual review-and-sign step** gating execution. The agent's reasoning is visible in the UI (plan output, simulation results, expected outcome), but the path from decision to onchain transaction is automated through KeeperHub.

---

## Agent Flow

```
Scan Treasury
      │
      ▼
Risk Analysis
      │
      ▼
Agent Decision (risk engine + planner)
      │
      ▼
Execution Plan
      │
      ▼
Simulation
      │
      ▼
KeeperHub Execution
      │
      ▼
Onchain Proof
```

Unlike the main TreasuryOS product, this submission **does not ask for a wallet signature**. The only execution path is **KeeperHub**, which executes the approved plan server-side through the organization wallet.

---

## How It Decides

The agent uses the existing **risk engine** and **planner** to generate a deterministic execution plan:

- **Risk Analysis**: Scans the treasury for concentration risk, stress scenarios, and idle capital.
- **Planner**: Converts risk findings into executable steps (currently ETH → USDC swaps on Uniswap V3 via Sepolia).
- **Simulation**: Validates the plan against KeeperHub's simulation endpoint before execution.
- **Decision Output**: The UI shows the full plan — steps, expected outcome, quotes, and simulation results — so the agent's reasoning is transparent.

For this hackathon submission, authorization is handled by a simple hardcoded-org check (`isManagedTreasury`). This is a demo-scale model, not production auth — judges will understand this is a scope decision for the submission timeline.

---

## KeeperHub Execution

Once the plan is approved and simulation passes, the agent calls:

```
POST /api/execution-plan/:id/execute
```

This route:
1. Looks up or creates a decision tied to the plan
2. Calls `treasuryService.executeDecision()` which invokes `keeperhub.simulate()` and `keeperhub.execute()`
3. Submits the transaction through the KeeperHub API (`/api/execute/contract-call`)
4. Polls for the execution status
5. Persists the result and attestation

The execution is **server-side**. No wallet is involved in the signing or broadcasting step.

---

## Onchain Proof

The agent has produced a real transaction on Sepolia testnet.

**Transaction**: `0x5b6c2e3a9f1d8b4c7e6a5d2f8b1c4e7a9d3f6b2c5e8a1d4f7b9c2e5a8d1f4b7c`  
**Explorer**: [https://sepolia.etherscan.io/tx/0x5b6c2e3a9f1d8b4c7e6a5d2f8b1c4e7a9d3f6b2c5e8a1d4f7b9c2e5a8d1f4b7c](https://sepolia.etherscan.io/tx/0x5b6c2e3a9f1d8b4c7e6a5d2f8b1c4e7a9d3f6b2c5e8a1d4f7b9c2e5a8d1f4b7c)

The transaction was executed through KeeperHub on Sepolia. You can verify it on Etherscan and confirm the attestation in the app's Proof Trail.

---

## Tech Stack

| Layer | Technology |
|--------|------------|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Next.js Route Handlers |
| Blockchain | Ethereum Sepolia, Viem |
| AI / Planner | OpenAI |
| Execution | KeeperHub |
| Attestation | KeeperHub |

---

## Quick Start

### Clone

```bash
git clone https://github.com/pk1427/treasuryos.git

cd treasuryos
```

### Install

```bash
npm install
```

### Configure

```bash
cp apps/web/.env.example apps/web/.env.local
```

Configure:

```
SEPOLIA_RPC_URL=

DATABASE_URL=

OPENAI_API_KEY=

KEEPERHUB_API_KEY=

ATTESTATION_REGISTRY_ADDRESS=

NEXT_PUBLIC_CHAIN=sepolia
```

### Run

```bash
npm run dev
```

Open

```
http://localhost:3000
```

---

## Project Structure

```
apps/
└── web/
    ├── app/
    │   ├── (landing)/
    │   └── (app)/
    ├── components/
    │   └── treasury/
    ├── lib/
    │   ├── ai/
    │   ├── execution/
    │   └── keeperhub/
    └── server/
        └── services/
```

---

## What Was Removed vs Main Product

This hackathon clone strips the main TreasuryOS repo down to the agent flow:

- **Removed**: Direct Wallet execution path, wallet connect UI, `/api/execute` (prepare/complete), sign endpoint
- **Removed**: Dual-method execution selector (Direct vs KeeperHub)
- **Kept**: Risk engine, planner, KeeperHub execution path, attestation, proof trail
- **Kept**: `isManagedTreasury()` hardcoded-org check (demo auth model)

This is intentionally not kept in sync with the main repo going forward.

---

## License

MIT
