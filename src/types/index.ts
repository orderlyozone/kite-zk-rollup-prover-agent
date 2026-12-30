/**
 * Core Type Definitions for kite-zk-rollup-prover-agent
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}

/**
 * Runtime boundary validation helpers.
 * These guards are additive and do not change any public type signatures.
 */

const KITE_TESTNET_CHAIN_ID = 2368;
const KITE_MAINNET_CHAIN_ID = 2369;
const HEX_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const HEX_DIGEST_PATTERN = /^0x[0-9a-fA-F]{64}$/;
const MAX_TIMEOUT_MS = 300_000;

export function isValidAddress(value: string): boolean {
  return typeof value === "string" && HEX_ADDRESS_PATTERN.test(value);
}

export function isValidPaymentRequirement(req: X402PaymentRequirement): boolean {
  if (req.scheme !== "x402") return false;
  if (req.network !== "kite-testnet" && req.network !== "kite-mainnet") return false;
  if (req.network === "kite-testnet" && req.chainId !== KITE_TESTNET_CHAIN_ID) return false;
  if (req.network === "kite-mainnet" && req.chainId !== KITE_MAINNET_CHAIN_ID) return false;
  if (req.amount <= 0n) return false;
  if (!isValidAddress(req.payee)) return false;
  if (!isValidAddress(req.tokenAddress)) return false;
  if (typeof req.nonce !== "string" || req.nonce.length === 0) return false;
  if (!Number.isFinite(req.expiry) || req.expiry <= 0) return false;
  return true;
}

export function isValidReceipt(receipt: X402Receipt): boolean {
  if (typeof receipt.receiptId !== "string" || receipt.receiptId.length === 0) return false;
  if (!isValidAddress(receipt.payer)) return false;
  if (!isValidAddress(receipt.payee)) return false;
  if (receipt.amount <= 0n) return false;
  if (typeof receipt.signature !== "string" || receipt.signature.length === 0) return false;
  if (!Number.isFinite(receipt.timestamp) || receipt.timestamp <= 0) return false;
  if (receipt.blockNumber !== undefined && (!Number.isInteger(receipt.blockNumber) || receipt.blockNumber < 0)) {
    return false;
  }
  return true;
}

export function isValidAgentConfig(config: AgentConfig): boolean {
  if (typeof config.agentId !== "string" || config.agentId.length === 0) return false;
  if (!isValidAddress(config.accountAddress)) return false;
  if (typeof config.rpcEndpoint !== "string" || config.rpcEndpoint.length === 0) return false;
  if (config.settlementThreshold < 0n) return false;
  if (!Number.isFinite(config.timeoutMs) || config.timeoutMs <= 0 || config.timeoutMs > MAX_TIMEOUT_MS) {
    return false;
  }
  return true;
}

export function isValidExecutionRecord(record: ExecutionRecord): boolean {
  if (typeof record.id !== "string" || record.id.length === 0) return false;
  if (record.status !== "PENDING" && record.status !== "VERIFIED" && record.status !== "FAILED") {
    return false;
  }
  if (!Number.isFinite(record.timestamp) || record.timestamp <= 0) return false;
  if (!HEX_DIGEST_PATTERN.test(record.payloadDigest)) return false;
  if (record.receipt !== undefined && !isValidReceipt(record.receipt)) return false;
  return true;
}

/**
 * Edge-case assertions for isValidReceipt blockNumber handling.
 * Kept inline to avoid adding test-framework dependencies.
 */
function assertReceiptBlockNumberBoundaries(): void {
  const base: X402Receipt = {
    receiptId: "rcpt-1",
    payer: "0x" + "a".repeat(40),
    payee: "0x" + "b".repeat(40),
    amount: 1n,
    signature: "0xsig",
    timestamp: 1_700_000_000,
  };

  const cases: Array<{ label: string; blockNumber: number | undefined; expected: boolean }> = [
    { label: "undefined blockNumber", blockNumber: undefined, expected: true },
    { label: "zero blockNumber", blockNumber: 0, expected: true },
    { label: "positive integer blockNumber", blockNumber: 42, expected: true },
    { label: "negative blockNumber", blockNumber: -1, expected: false },
    { label: "fractional blockNumber", blockNumber: 1.5, expected: false },
    { label: "NaN blockNumber", blockNumber: Number.NaN, expected: false },
  ];

  for (const c of cases) {
    const receipt: X402Receipt =
      c.blockNumber === undefined ? { ...base } : { ...base, blockNumber: c.blockNumber };
    const actual = isValidReceipt(receipt);
    if (actual !== c.expected) {
      throw new Error(
        `isValidReceipt blockNumber case failed (${c.label}): expected ${c.expected}, got ${actual}`
      );
    }
  }
}

assertReceiptBlockNumberBoundaries();
