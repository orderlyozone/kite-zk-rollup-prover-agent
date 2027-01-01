import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * ZkRollupProverAgent
 * Lightweight zk-SNARK Prover Node Coordinator & State Validator for Kite L2
 *
 * Coordinates prover operations for a single agent identity on the Kite L2
 * network (chainId 2368). Each processed operation is recorded in memory with a
 * SHA-256 digest of its payload and, when supplied, an associated x402 payment
 * receipt used to mark the record as verified.
 */
export class ZkRollupProverAgent {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  /**
   * Create a new prover agent bound to the given configuration and signing key.
   *
   * @param config - Agent configuration, including the agent id and account address.
   * @param privateKey - Private key used by the x402 payment handler to sign receipts.
   */
  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  /**
   * Log initialization of the agent for its configured identity on Kite Network.
   *
   * @remarks This method currently only emits a startup log line; it does not
   * perform any network handshake or state mutation.
   */
  public initialize(): void {
    console.log(`[ZkRollupProverAgent] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  /**
   * Process an operation payload and persist a corresponding execution record.
   *
   * The payload is serialized and hashed with SHA-256 to produce a stable
   * `payloadDigest`. If a receipt is provided the record is marked `VERIFIED`,
   * otherwise it starts as `PENDING`.
   *
   * @param payload - Arbitrary operation payload to digest and record.
   * @param receipt - Optional x402 receipt proving payment for the operation.
   * @returns The newly created {@link ExecutionRecord}, already stored by id.
   * @throws {TypeError} If `payload` is not a plain object or cannot be serialized.
   */
  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      throw new TypeError("[ZkRollupProverAgent] processOperation requires a non-null object payload");
    }

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    if (typeof payloadStr !== "string") {
      throw new TypeError("[ZkRollupProverAgent] payload could not be serialized to JSON");
    }
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    // Only treat a receipt as valid proof when it carries a non-empty id.
    const hasValidReceipt = !!receipt && typeof receipt.id === "string" && receipt.id.trim().length > 0;

    const record: ExecutionRecord = {
      id,
      status: hasValidReceipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt: hasValidReceipt ? receipt : undefined,
    };

    this.records.set(id, record);
    return record;
  }

  /**
   * Look up a previously processed execution record by its id.
   *
   * @param id - The operation id (e.g. `op_<hex>`) returned by {@link processOperation}.
   * @returns The matching record, or `undefined` if no record exists for the id.
   */
  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  /**
   * Compute aggregate counts across all stored execution records.
   *
   * @returns An object with the total number of records and how many of them
   * have status `VERIFIED`.
   */
  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
