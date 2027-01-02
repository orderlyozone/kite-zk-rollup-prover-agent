# kite-zk-rollup-prover-agent

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Lightweight zk-SNARK Prover Node Coordinator & State Validator for Kite L2

---

## 🌟 Overview

**`kite-zk-rollup-prover-agent`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ ZkRollupProverAgent Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ ZkRollupProverAgent Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/orderlyozone/kite-zk-rollup-prover-agent.git
cd kite-zk-rollup-prover-agent

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { ZkRollupProverAgent, X402PaymentHandler } from "@orderlyozone/kite-zk-rollup-prover-agent";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
};

// 2. Initialize the Engine
const engine = new ZkRollupProverAgent(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

---

## 🛡️ Input Validation & Boundary Checks

Every request is validated at the gateway boundary before any state anchor is written or any prover work is scheduled. Invalid input is rejected deterministically with a typed error rather than being silently coerced.

* **Operation payloads** — `action` must be a non-empty string and `parameters` must be a plain object. Missing or malformed fields are rejected before digest computation.
* **Payment headers** — `X-Payment-Receipt` must be a non-empty, well-formed hex-encoded signature; empty, truncated, or non-hex values are rejected with `400 Bad Request`.
* **Receipt expiry** — receipts outside their validity window fail verification and trigger a fresh `402 Payment Required` challenge instead of executing the operation.
* **Numeric bounds** — `settlementThreshold` must be a non-negative `bigint` and `timeoutMs` must be a positive finite number; out-of-range configuration values fail fast at `initialize()`.
* **RPC endpoint** — `rpcEndpoint` must be a valid `http(s)` URL, preventing accidental calls to malformed or unsupported transports.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

### Edge Cases Covered

In addition to the happy paths, the suite asserts deterministic rejection behavior for malformed inputs, so regressions surface immediately:

* **Malformed payment headers** — an `X-Payment-Receipt` value that is empty, truncated, or not a valid hex-encoded signature must be rejected before any state anchor is written.
* **Expired x402 receipts** — receipts whose validity window has elapsed must fail verification and re-issue a fresh `402 Payment Required` challenge rather than executing the operation.
* **Digest stability** — identical operation payloads must always produce the same `payloadDigest`, independent of key insertion order.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
