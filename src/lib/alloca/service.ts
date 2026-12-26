import { ApiError, chainUnavailable, rule } from "./errors.ts";
import type { ListInput, ProposalInput, ReserveInput } from "./input.ts";
import type { DropRecord, PermitRecord, ReservationRecord } from "./layout.ts";
import { dropStates, objectUrl, reservationStates, transactionUrl } from "./model.ts";
import type { EventFilters, ProtocolConfig, ProtocolReader, ReceiptEvidence, RejectionFilters } from "./model.ts";

export type BuildInput = Exclude<ProposalInput, { action: "purchase" }> | (Extract<ProposalInput, { action: "purchase" }> & { lockedPriceMist: string });
export type Build = (input: BuildInput) => Promise<string>;
const maxU64 = 18446744073709551615n;
const expired = (timestamp: string, now: string) => BigInt(timestamp) <= BigInt(now);
const emptyAddress = /^0x0+$/;

function descending(total: string, before: string | undefined, limit: number) {
  let n = BigInt(total);
  if (before && BigInt(before) <= n) n = BigInt(before) - 1n;
  const numbers: string[] = [];
  while (n > 0n && numbers.length < limit) numbers.push(String(n--));
  return { numbers, nextCursor: n > 0n ? numbers.at(-1)! : null };
}

export class AllocaService {
  readonly config: ProtocolConfig;
  private readonly reader: ProtocolReader;
  private readonly build: Build;

  constructor(config: ProtocolConfig, reader: ProtocolReader, build: Build) {
    this.config = config;
    this.reader = reader;
    this.build = build;
  }

  private direct() { return { network: this.config.network, source: "sui_full_node" as const }; }
  private indexed() { return { network: this.config.network, source: "sui_graphql_index" as const }; }

  private dropView(drop: DropRecord) {
    const { activeHolds, purchases, reservations, state, ...publicFields } = drop;
    const available = BigInt(drop.supply) - BigInt(drop.sold) - BigInt(drop.held);
    if (!dropStates[state] || available < 0n || activeHolds.size !== drop.held) throw chainUnavailable();
    return { ...publicFields, available: String(available), reservationCount: reservations.size, state: dropStates[state], currency: "SUI" as const, explorerUrl: objectUrl(this.config.network, drop.id) };
  }

  private permitView(permit: PermitRecord, now: string) {
    const remaining = BigInt(permit.usageLimit) - BigInt(permit.used);
    if (remaining < 0n) throw chainUnavailable();
    const status = permit.revoked ? "revoked" : expired(permit.expiresAtMs, now) ? "expired" : remaining === 0n ? "exhausted" : "active";
    return { ...permit, remaining: String(remaining), status, explorerUrl: objectUrl(this.config.network, permit.id) };
  }

  private reservationView(row: ReservationRecord, now: string) {
    const { state, ...data } = row;
    if (!reservationStates[state]) throw chainUnavailable();
    return { ...data, state: state === 0 && expired(row.expiresAtMs, now) ? "expired_pending_cleanup" : reservationStates[state], currency: "SUI" as const, receiptUrl: row.receiptId ? objectUrl(this.config.network, row.receiptId) : null };
  }

  private receiptView(receipt: ReceiptEvidence) {
    return { ...receipt, currency: "SUI" as const, explorerUrl: objectUrl(this.config.network, receipt.id), purchaseTransactionUrl: receipt.purchaseDigest ? transactionUrl(this.config.network, receipt.purchaseDigest) : null };
  }

  async protocol() {
    const [registry, clockMs] = await Promise.all([this.reader.registry(), this.reader.clock()]);
    return { ...this.direct(), packageId: this.config.packageId, registryId: registry.id, dropCount: registry.count, clockMs, packageUrl: objectUrl(this.config.network, this.config.packageId), registryUrl: objectUrl(this.config.network, registry.id) };
  }

  async listDrops(input: ListInput) {
    const registry = await this.reader.registry();
    const page = descending(registry.count, input.before, input.limit ?? 10);
    const records = await this.reader.drops(registry.tableId, page.numbers);
    const items = records.map((drop) => this.dropView(drop)).filter((drop) =>
      ((input.state ?? "active") === "all" || drop.state === "active") && (!input.merchant || input.merchant === drop.merchant));
    return { ...this.direct(), items, nextCursor: page.nextCursor, registryDropCount: registry.count };
  }

  async drop(dropId: string) { return { ...this.direct(), drop: this.dropView(await this.reader.drop(dropId)) }; }

  async policy(dropId: string) {
    const { drop } = await this.drop(dropId);
    return { ...this.direct(), policy: {
      dropId, state: drop.state, currency: drop.currency, priceMist: drop.priceMist, holdMs: drop.holdMs, customerCap: drop.customerCap,
      maxConcurrentHoldsPerCustomer: 1, permitRequired: true, canAgentPay: false, checkoutSigner: "customer",
      payment: "exact_locked_price", expiry: "permissionless_cleanup_required", expiryRestoresPermitUse: false,
      revocationCancelsExistingHold: false, pauseOrCloseCancelsExistingHold: false, customerLimitBasis: "wallet_address",
    } };
  }

  async permit(permitId: string) {
    const [permit, clockMs] = await Promise.all([this.reader.permit(permitId), this.reader.clock()]);
    return { ...this.direct(), clockMs, permit: this.permitView(permit, clockMs) };
  }

  async permits(input: { customer: string; cursor?: string; limit?: number }) {
    const [page, clockMs] = await Promise.all([this.reader.events({ type: "PermitCreated", sender: input.customer, cursor: input.cursor, limit: input.limit }), this.reader.clock()]);
    const items = await Promise.all(page.items.flatMap((event) => event.name === "PermitCreated" && event.data.customer === input.customer ? [this.reader.permit(event.data.permitId).then((permit) => this.permitView(permit, clockMs))] : []));
    return { ...this.direct(), discoverySource: "sui_graphql_index", ...page, clockMs, items };
  }

  async reservation(dropId: string, number: string) {
    const drop = await this.reader.drop(dropId);
    const [row, clockMs] = await Promise.all([this.reader.reservation(drop, number), this.reader.clock()]);
    return { ...this.direct(), clockMs, reservation: this.reservationView(row, clockMs) };
  }

  async reservations(dropId: string, input: { before?: string; limit?: number; customer?: string }) {
    const drop = await this.reader.drop(dropId);
    const page = descending(drop.reservations.size, input.before, input.limit ?? 10);
    const [rows, clockMs] = await Promise.all([this.reader.reservations(drop, page.numbers), this.reader.clock()]);
    return { ...this.direct(), clockMs, items: rows.filter((row) => !input.customer || row.customer === input.customer).map((row) => this.reservationView(row, clockMs)), nextCursor: page.nextCursor };
  }

  async customer(dropId: string, customer: string) {
    const drop = await this.reader.drop(dropId);
    const [number, purchaseCount, clockMs] = await Promise.all([this.reader.activeNumber(drop, customer), this.reader.purchaseCount(drop, customer), this.reader.clock()]);
    const row = number === null ? null : this.reservationView(await this.reader.reservation(drop, number), clockMs);
    return { ...this.direct(), clockMs, dropId, customer, purchaseCount, activeReservation: row?.state === "active" || row?.state === "expired_pending_cleanup" ? row : null };
  }

  async receipt(id: string) {
    return { ...this.direct(), receipt: this.receiptView(await this.reader.receipt(id)) };
  }

  async receipts(input: { customer: string; limit?: number; cursor?: string }) {
    const page = await this.reader.receipts(input.customer, input.limit ?? 10, input.cursor);
    return { ...this.direct(), ...page, items: page.items.map((receipt) => this.receiptView(receipt)) };
  }

  async events(input: EventFilters) { return { ...this.indexed(), ...await this.reader.events(input) }; }
  async rejections(input: RejectionFilters) { return { ...this.indexed(), ...await this.reader.rejections(input) }; }
  private transactionSource(tx: { source?: string }) { return tx.source === "sui_graphql_index" ? this.indexed() : this.direct(); }
  async transaction(digest: string) {
    const transaction = await this.reader.transaction(digest);
    return { ...this.transactionSource(transaction), transaction };
  }

  async verifyReservation(digest: string, request: ReserveInput) {
    const { transaction } = await this.transaction(digest);
    const source = this.transactionSource(transaction);
    if (transaction.status === "failed") return { ...source, status: "failed" as const, transaction, reservation: null, reservationMatched: false };
    const { dropId, permitId, customer, agent } = request;
    const match = transaction.events.find((ev) => ev.name === "ReservationCreated" &&
      ev.data.dropId === dropId && ev.data.permitId === permitId && ev.data.customer === customer && ev.data.agent === agent &&
      ev.sender === agent && transaction.sender === agent);
    if (!match || match.name !== "ReservationCreated") throw new ApiError("TRANSACTION_EVIDENCE_MISMATCH", 409, "The confirmed transaction does not prove this exact reservation request.");
    return { ...source, status: "confirmed" as const, transaction, confirmedEvent: match, reservation: match.data, reservationMatched: true };
  }

  private async reserveVerdict(input: ReserveInput) {
    const [drop, permit, clockMs] = await Promise.all([this.reader.drop(input.dropId), this.reader.permit(input.permitId), this.reader.clock()]);
    const base = { clockMs, dropId: drop.id, permitId: permit.id, expectedSigner: input.agent };
    const fail = (error: ApiError) => ({ ...base, error });
    if (drop.state !== 1) return fail(rule(2));
    if (permit.agent !== input.agent) return fail(rule(6));
    if (permit.customer !== input.customer) return fail(rule(7));
    if (permit.dropId !== input.dropId) return fail(rule(8));
    if (permit.revoked) return fail(rule(9));
    if (expired(permit.expiresAtMs, clockMs)) return fail(rule(10));
    if (BigInt(drop.priceMist) > BigInt(permit.maxPriceMist)) return fail(rule(12));
    if (BigInt(permit.used) >= BigInt(permit.usageLimit)) return fail(rule(11));
    const [number, count] = await Promise.all([this.reader.activeNumber(drop, input.customer), this.reader.purchaseCount(drop, input.customer)]);
    if (number !== null) {
      const current = await this.reader.reservation(drop, number);
      if (current.state !== 0) throw new ApiError("READ_STATE_CHANGED", 409, "The hold changed during preflight. Refresh and retry.");
      return fail(rule(expired(current.expiresAtMs, clockMs) ? 22 : 13));
    }
    if (BigInt(count) >= BigInt(drop.customerCap)) return fail(rule(14));
    if (this.dropView(drop).available === "0") return fail(rule(5));
    if (BigInt(drop.holdMs) > maxU64 - BigInt(clockMs)) return fail(rule(4));
    return { ...base, error: null };
  }

  async eligibility(input: ReserveInput) {
    const { error, ...detail } = await this.reserveVerdict(input);
    return { ...this.direct(), ...detail, eligible: error === null, advisory: true, error: error?.body() ?? null };
  }

  async prepare(input: ProposalInput) {
    let buildInput: BuildInput;
    if (input.action === "reserve") {
      const { error } = await this.reserveVerdict(input);
      if (error) throw error;
      buildInput = input;
    } else {
      switch (input.action) {
        case "create_drop": await this.reader.registry(); break;
        case "create_permit": {
          const [, now] = await Promise.all([this.reader.drop(input.dropId), this.reader.clock()]);
          if (input.signer === input.agent || emptyAddress.test(input.agent)) throw rule(23);
          if (expired(input.expiresAtMs, now)) throw rule(10);
          break;
        }
        case "revoke_permit": {
          const permit = await this.reader.permit(input.permitId);
          if (permit.customer !== input.signer) throw rule(18);
          if (permit.revoked) throw rule(9);
          break;
        }
        case "release_expired": case "release_own": case "purchase": {
          const { reservation: row } = await this.reservation(input.dropId, input.reservationNumber);
          if ((input.action === "release_expired" ? input.customer : input.signer) !== row.customer) throw rule(input.action === "release_expired" ? 15 : 18);
          if (row.state !== "active" && row.state !== "expired_pending_cleanup") throw rule(15);
          if (input.action === "release_expired" && row.state !== "expired_pending_cleanup") throw rule(17);
          if (input.action !== "release_expired" && row.state === "expired_pending_cleanup") throw rule(16);
          if (input.action === "purchase") return this.proposal({ ...input, lockedPriceMist: row.priceMist });
          break;
        }
        default: {
          const drop = await this.reader.drop(input.dropId);
          if (drop.merchant !== input.signer) throw rule(1);
          if (input.action === "activate_drop" && ![0, 2].includes(drop.state)) throw rule(3);
          if (input.action === "pause_drop" && drop.state !== 1) throw rule(3);
          if ((input.action === "close_drop" || input.action === "update_drop") && drop.state === 3) throw rule(3);
          if (input.action === "update_drop") {
            if (BigInt(input.supply) < BigInt(drop.held) + BigInt(drop.sold)) throw rule(24);
            if (drop.held !== "0" && BigInt(input.customerCap) < BigInt(drop.customerCap)) throw rule(25);
          }
          if (input.action === "withdraw_proceeds" && drop.proceedsMist === "0") throw rule(21);
        }
      }
      buildInput = input;
    }
    return this.proposal(buildInput);
  }

  private async proposal(input: BuildInput) {
    return {
      network: this.config.network, status: "signature_required" as const, format: "sui_transaction_kind_bcs_base64" as const,
      action: input.action, packageId: this.config.packageId, expectedSigner: input.action === "reserve" ? input.agent : input.signer,
      transactionKind: await this.build(input), ...(input.action === "purchase" ? { lockedPriceMist: input.lockedPriceMist, currency: "SUI" } : {}),
      next: "Review, sign and submit with your own signer, then verify the transaction digest. This proposal has not changed chain state.",
    };
  }
}
