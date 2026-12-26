import { bcs } from "@mysten/sui/bcs";
import { ObjectError, TransactionError } from "@mysten/sui/client";
import { RpcError, SuiGrpcClient } from "@mysten/sui/grpc";
import { Transaction } from "@mysten/sui/transactions";
import { deriveDynamicFieldID, normalizeSuiAddress, normalizeStructTag } from "@mysten/sui/utils";
import { z } from "zod";
import { ApiError, chainUnavailable, moveFailure } from "./errors.ts";
import { clockLayout, dropLayout, eventLayouts, permitLayout, receiptLayout, registryLayout, reservationLayout } from "./layout.ts";
import type { DropRecord, ProtocolEvent, ReservationRecord } from "./layout.ts";
import { transactionUrl } from "./model.ts";
import type { EventEvidence, EventFilters, ProtocolConfig, ProtocolReader, ReceiptEvidence, RejectionFilters, TransactionEvidence } from "./model.ts";

export const TESTNET_CHAIN_ID = "69WiPg3DAQiwdxfncX6wYQ2siKwAe6L9BZthQea3JNMD";
const signal = () => AbortSignal.timeout(12_000);
const byNumber = (n: string) => ({ type: "u64", bcs: bcs.u64().serialize(n).toBytes() });
const byAddress = (a: string) => ({ type: "address", bcs: bcs.Address.serialize(a).toBytes() });
const dropField = bcs.struct("DropField", { id: bcs.Address, key: bcs.u64(), value: bcs.Address });
const reservationField = bcs.struct("ReservationField", { id: bcs.Address, key: bcs.u64(), value: reservationLayout });
const integer = z.union([z.string().regex(/^\d+$/), z.number().int().nonnegative()]).transform(String);
const checkpointSchema = z.object({ sequenceNumber: integer, timestamp: z.string() });
const pageInfo = z.object({ startCursor: z.string().nullable(), hasPreviousPage: z.boolean() });
const eventPage = z.object({ checkpoint: checkpointSchema, events: z.object({ pageInfo, nodes: z.array(z.object({
  sequenceNumber: integer, timestamp: z.string().nullable(), transaction: z.object({ digest: z.string() }),
  sender: z.object({ address: z.string() }), contents: z.object({ bcs: z.string(), type: z.object({ repr: z.string() }) }),
})) }) });
// The public full node prunes old transactions. The index retains them, so this is the
// fallback read for a digest the full node can no longer serve. It is still chain data,
// read from Sui's index rather than from the live full node.
const indexedTransactionSchema = z.object({
  chainIdentifier: z.string(),
  transaction: z.object({
    digest: z.string(),
    sender: z.object({ address: z.string() }).nullable(),
    effects: z.object({
      status: z.enum(["SUCCESS", "FAILURE"]),
      checkpoint: checkpointSchema,
      executionError: z.object({
        abortCode: integer.nullable(),
        function: z.object({ name: z.string() }).nullable(),
        module: z.object({ name: z.string(), package: z.object({ address: z.string() }) }).nullable(),
      }).nullable(),
      events: z.object({ nodes: z.array(z.object({
        contents: z.object({ bcs: z.string(), type: z.object({ repr: z.string() }) }),
        sender: z.object({ address: z.string() }), sequenceNumber: integer, timestamp: z.string().nullable(),
      })) }),
    }),
  }).nullable(),
});
const rejectionPage = z.object({ checkpoint: checkpointSchema, transactions: z.object({ pageInfo, nodes: z.array(z.object({
  digest: z.string(), sender: z.object({ address: z.string() }), transactionBcs: z.string().nullish(), effects: z.object({
    status: z.enum(["SUCCESS", "FAILURE"]), timestamp: z.string().nullable(), executionError: z.object({
      abortCode: integer.nullable(), function: z.object({ name: z.string() }).nullable(),
      module: z.object({ name: z.string(), package: z.object({ address: z.string() }) }).nullable(),
    }).nullable(),
  }),
})) }) });

// Only explicit upstream not-found signals may become an empty value. Timeouts and rate limits fail closed.
function notFound(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (err instanceof ObjectError || err instanceof TransactionError) && err.reason === "notFound";
}

function pruned(err: unknown): boolean {
  return err instanceof RpcError && err.code === "OUT_OF_RANGE";
}

function indexedReserveDrops(transactionBcs: string | null | undefined, packageId: string) {
  try {
    if (!transactionBcs) throw new Error("Missing transaction bytes");
    const { inputs, commands } = Transaction.from(Buffer.from(transactionBcs, "base64")).getData();
    return commands.flatMap((command) => {
      if (command.$kind !== "MoveCall") return [];
      const call = command.MoveCall;
      if (normalizeSuiAddress(call.package) !== packageId || call.module !== "protocol" || call.function !== "reserve") return [];
      const arg = call.arguments[0];
      const input = arg?.$kind === "Input" ? inputs[arg.Input] : undefined;
      const shared = input?.$kind === "Object" && input.Object.$kind === "SharedObject" ? input.Object.SharedObject : null;
      return [shared ? normalizeSuiAddress(shared.objectId) : null];
    });
  } catch {
    throw new ApiError("INDEX_UNAVAILABLE", 503, "The index did not return readable transaction inputs for this drop filter. Inspect an individual digest or retry shortly.");
  }
}

export class SuiReader implements ProtocolReader {
  readonly client: SuiGrpcClient;
  readonly config: ProtocolConfig;

  constructor(config: ProtocolConfig) {
    this.config = config;
    this.client = new SuiGrpcClient({ network: config.network, baseUrl: config.grpcUrl, timeout: 12_000 });
  }

  async assertNetwork() {
    const { chainIdentifier } = await this.client.getChainIdentifier({ signal: signal() });
    if ((this.config.network === "testnet") !== (chainIdentifier === TESTNET_CHAIN_ID)) {
      throw new ApiError("NETWORK_MISMATCH", 503, "The configured Sui full node does not match the selected network.");
    }
    return chainIdentifier;
  }

  private type(name: string) { return `${this.config.packageId}::protocol::${name}`; }

  private matches(actual: string, expected: string) {
    return normalizeStructTag(actual) === normalizeStructTag(expected);
  }

  private async singleObject(id: string, type: string, error: ApiError) {
    const { objects } = await this.client.getObjects({ objectIds: [id], include: { content: true, previousTransaction: true }, signal: signal() });
    const obj = objects[0];
    if (obj instanceof Error) throw notFound(obj) ? error : chainUnavailable();
    if (!obj?.content) throw chainUnavailable();
    if (!this.matches(obj.type, type)) throw error;
    return obj;
  }

  private async single<T>(id: string, type: string, parser: { parse: (bytes: Uint8Array) => T }, error: ApiError) {
    const obj = await this.singleObject(id, type, error);
    return parser.parse(obj.content);
  }

  private async fields<T>(parentId: string, numbers: string[], nameType: string, parser: { parse: (data: Uint8Array) => { key: string; value: T } }) {
    if (numbers.length === 0) return [];
    const objectIds = numbers.map((number) => deriveDynamicFieldID(parentId, "u64", byNumber(number).bcs));
    const { objects } = await this.client.getObjects({ objectIds, include: { content: true }, signal: signal() });
    if (objects.length !== numbers.length) throw chainUnavailable();
    return objects.map((obj, index) => {
      if (obj instanceof Error || !obj.content || !this.matches(obj.type, `0x2::dynamic_field::Field<u64,${nameType}>`)) throw chainUnavailable();
      const row = parser.parse(obj.content);
      if (row.key !== numbers[index] || obj.objectId !== objectIds[index]) throw chainUnavailable();
      return row.value;
    });
  }

  private async field<T>(parentId: string, name: { type: string; bcs: Uint8Array }, valueType: string, layout: { parse: (bytes: Uint8Array) => T }): Promise<T | null> {
    let result;
    try {
      result = await this.client.getDynamicField({ parentId, name, signal: signal() });
    } catch (error) {
      if (notFound(error)) return null;
      throw error;
    }
    const { type, bcs: bytes } = result.dynamicField.value;
    if (valueType !== "u64" ? !this.matches(type, valueType) : type !== "u64") throw chainUnavailable();
    return layout.parse(bytes);
  }

  async registry() {
    const registry = await this.single(this.config.registryId, this.type("Registry"), registryLayout, new ApiError("REGISTRY_NOT_FOUND", 503, "The configured registry is not on this network."));
    return { id: registry.id, count: registry.drops.size, tableId: registry.drops.id };
  }

  async clock() {
    const value = await this.single(normalizeSuiAddress("0x6"), "0x2::clock::Clock", clockLayout, chainUnavailable());
    return value.timestampMs;
  }

  async drops(tableId: string, numbers: string[]) {
    const ids = await this.fields(tableId, numbers, "0x2::object::ID", dropField);
    if (ids.length === 0) return [];
    const { objects } = await this.client.getObjects({ objectIds: ids, include: { content: true }, signal: signal() });
    if (objects.length !== ids.length) throw chainUnavailable();
    return objects.map((obj, index) => {
      if (obj instanceof Error || !obj.content || obj.objectId !== ids[index] || !this.matches(obj.type, this.type("Drop"))) throw chainUnavailable();
      return dropLayout.parse(obj.content);
    });
  }

  drop(id: string) {
    return this.single(id, this.type("Drop"), dropLayout, new ApiError("DROP_NOT_FOUND", 404, "No Alloca drop exists with this ID."));
  }

  permit(id: string) {
    return this.single(id, this.type("AgentPermit"), permitLayout, new ApiError("PERMIT_NOT_FOUND", 404, "No Alloca agent permit exists with this ID."));
  }

  async reservation(drop: DropRecord, number: string) {
    const value = await this.field(drop.reservations.id, byNumber(number), this.type("Reservation"), reservationLayout);
    if (value === null) throw new ApiError("RESERVATION_NOT_FOUND", 404, "No reservation exists with this number on the drop.");
    if (value.dropId !== drop.id || value.reservationNumber !== number) throw chainUnavailable();
    return value;
  }

  async reservations(drop: DropRecord, numbers: string[]): Promise<ReservationRecord[]> {
    const values = await this.fields(drop.reservations.id, numbers, this.type("Reservation"), reservationField);
    if (values.some((value, i) => value.dropId !== drop.id || value.reservationNumber !== numbers[i])) throw chainUnavailable();
    return values;
  }

  activeNumber(drop: DropRecord, customer: string) {
    return this.field(drop.activeHolds.id, byAddress(customer), "u64", bcs.u64());
  }

  async purchaseCount(drop: DropRecord, customer: string) {
    return (await this.field(drop.purchases.id, byAddress(customer), "u64", bcs.u64())) ?? "0";
  }

  async receipt(id: string) {
    const obj = await this.singleObject(id, this.type("Receipt"), new ApiError("RECEIPT_NOT_FOUND", 404, "No Alloca receipt exists with this ID."));
    // Receipt has no transfer or mutator entry point. The object's previous transaction is its purchase.
    return { ...receiptLayout.parse(obj.content), purchaseDigest: obj.previousTransaction };
  }

  async receipts(customer: string, limit: number, cursor?: string) {
    const result = await this.client.listOwnedObjects({ owner: customer, type: this.type("Receipt"), include: { content: true, previousTransaction: true }, limit, cursor, signal: signal() });
    const items: ReceiptEvidence[] = result.objects.map((obj) => {
      if (!obj.content || !this.matches(obj.type, this.type("Receipt"))) throw chainUnavailable();
      const receipt = receiptLayout.parse(obj.content);
      if (receipt.customer !== customer) throw chainUnavailable();
      return { ...receipt, purchaseDigest: obj.previousTransaction };
    });
    return { items, nextCursor: result.hasNextPage ? result.cursor : null };
  }

  private event(type: string, bytes: Uint8Array): ProtocolEvent | null {
    const [pkg, module, name] = type.split("::");
    if (!pkg || normalizeSuiAddress(pkg) !== this.config.packageId || module !== "protocol" || !Object.hasOwn(eventLayouts, name)) return null;
    const key = name as keyof typeof eventLayouts;
    return { name: key, data: eventLayouts[key].parse(bytes) } as ProtocolEvent;
  }

  private async indexedTransaction(digest: string): Promise<TransactionEvidence> {
    const result = await this.indexed(`query TransactionEvidence($digest: String!) {
      chainIdentifier
      transaction(digest: $digest) {
        digest
        sender { address }
        effects {
          status
          checkpoint { sequenceNumber timestamp }
          executionError { abortCode function { name } module { name package { address } } }
          events(first: 50) { nodes { contents { bcs type { repr } } sender { address } sequenceNumber timestamp } }
        }
      }
    }`, { digest }, indexedTransactionSchema);
    const tx = result.transaction;
    if (!tx) throw new ApiError("TRANSACTION_NOT_CONFIRMED", 404, "This Sui index does not know this digest yet. Retry or check the network.");
    const explorerUrl = transactionUrl(this.config.network, digest);
    const events = tx.effects.events.nodes.flatMap((item) => {
      const event = this.event(item.contents.type.repr, Buffer.from(item.contents.bcs, "base64"));
      return event ? [{ ...event, digest, eventIndex: item.sequenceNumber, sender: normalizeSuiAddress(item.sender.address), timestamp: item.timestamp, explorerUrl }] : [];
    });
    const failure = tx.effects.executionError;
    const own = failure?.module?.name === "protocol" && normalizeSuiAddress(failure.module.package.address) === this.config.packageId;
    const decoded = own ? moveFailure(failure?.abortCode) : null;
    return {
      digest: tx.digest, status: tx.effects.status === "SUCCESS" ? "confirmed" : "failed",
      sender: tx.sender ? normalizeSuiAddress(tx.sender.address) : null, checkpoint: tx.effects.checkpoint.sequenceNumber,
      error: tx.effects.status === "SUCCESS" ? null : decoded ?? { code: "TRANSACTION_FAILED", message: "Sui executed the transaction but it failed. Inspect the source transaction for details." },
      events, explorerUrl, source: "sui_graphql_index",
    };
  }

  async transaction(digest: string): Promise<TransactionEvidence> {
    let result;
    try {
      result = await this.client.getTransaction({ digest, include: { events: true }, signal: signal() });
    } catch (error) {
      // Once a public full node prunes a checkpoint range it returns OUT_OF_RANGE
      // (or notFound). Fall back to the retained Sui index before reporting failure.
      if ((notFound(error) || pruned(error)) && this.config.graphqlUrl) return this.indexedTransaction(digest);
      if (notFound(error)) throw new ApiError("TRANSACTION_NOT_CONFIRMED", 404, "This full node does not know this digest yet. Retry or check the network.");
      if (pruned(error)) throw new ApiError("CHAIN_UNAVAILABLE", 503, "This full node has pruned this transaction and no index fallback is configured.");
      throw error;
    }
    const tx = result.Transaction ?? result.FailedTransaction;
    const explorerUrl = transactionUrl(this.config.network, digest);
    const events = tx.events.flatMap((item, i) => {
      const event = this.event(item.eventType, item.bcs);
      return event ? [{ ...event, digest, eventIndex: String(i), sender: normalizeSuiAddress(item.sender), timestamp: null, explorerUrl }] : [];
    });
    const error = tx.status.error;
    const abort = error?.$kind === "MoveAbort" ? error.MoveAbort : null;
    const decoded = abort?.location?.package && abort.location.module === "protocol" && normalizeSuiAddress(abort.location.package) === this.config.packageId
      ? moveFailure(abort.abortCode) : null;
    return {
      digest: tx.digest, status: tx.status.success ? "confirmed" : "failed", sender: normalizeSuiAddress(tx.sender), checkpoint: tx.checkpoint,
      error: tx.status.success ? null : decoded ?? { code: "TRANSACTION_FAILED", message: "Sui executed the transaction but it failed. Inspect the source transaction for details." },
      events, explorerUrl, source: "sui_full_node",
    };
  }

  private async indexed<T>(query: string, variables: Record<string, unknown>, schema: z.ZodType<T>) {
    if (!this.config.graphqlUrl) throw new ApiError("INDEX_UNAVAILABLE", 503, "No Sui GraphQL index is configured for this network.");
    let data;
    try {
      const res = await fetch(this.config.graphqlUrl, {
        method: "POST", headers: { "content-type": "application/json" },
        cache: "no-store", signal: signal(), body: JSON.stringify({ query, variables }),
      });
      if (!res.ok) throw new Error();
      const reply = await res.json();
      if (reply.errors?.length || reply.data?.chainIdentifier !== await this.assertNetwork()) throw new Error();
      data = schema.parse(reply.data);
    } catch {
      throw new ApiError("INDEX_UNAVAILABLE", 503, "The Sui GraphQL index could not serve a reliable page. Use a direct object or transaction read or retry shortly.");
    }
    return data;
  }

  async events(filters: EventFilters) {
    const result = await this.indexed(`query Activity($limit: Int!, $cursor: String, $filter: EventFilter!) {
      chainIdentifier checkpoint { sequenceNumber timestamp }
      events(last: $limit, before: $cursor, filter: $filter) {
        pageInfo { startCursor hasPreviousPage }
        nodes { sequenceNumber timestamp transaction { digest } sender { address } contents { bcs type { repr } } }
      }
    }`, { limit: filters.limit ?? 10, cursor: filters.cursor, filter: { type: filters.type ? this.type(filters.type) : `${this.config.packageId}::protocol`, sender: filters.sender } }, eventPage);
    const items: EventEvidence[] = result.events.nodes.reverse().map((row) => {
      const event = this.event(row.contents.type.repr, Buffer.from(row.contents.bcs, "base64"));
      if (!event) throw chainUnavailable();
      const { digest } = row.transaction;
      return { ...event, digest, eventIndex: row.sequenceNumber, sender: normalizeSuiAddress(row.sender.address), timestamp: row.timestamp, explorerUrl: transactionUrl(this.config.network, digest) };
    });
    return { items, nextCursor: result.events.pageInfo.hasPreviousPage ? result.events.pageInfo.startCursor : null, indexCheckpoint: result.checkpoint.sequenceNumber, indexTimestamp: result.checkpoint.timestamp };
  }

  async rejections(filters: RejectionFilters) {
    // The public index accepts only one of function and affectedObject. Page by the
    // protocol function, then match the actual first Move argument for a drop filter.
    const result = await this.indexed(`query Rejections($limit: Int!, $cursor: String, $filter: TransactionFilter!, $withDropInput: Boolean!) {
      chainIdentifier checkpoint { sequenceNumber timestamp }
      transactions(last: $limit, before: $cursor, filter: $filter) {
        pageInfo { startCursor hasPreviousPage }
        nodes {
          digest sender { address } transactionBcs @include(if: $withDropInput)
          effects { status timestamp executionError { abortCode function { name } module { name package { address } } } }
        }
      }
    }`, { limit: filters.limit ?? 10, cursor: filters.cursor, filter: { function: this.type("reserve") }, withDropInput: Boolean(filters.dropId) }, rejectionPage);
    const items = result.transactions.nodes.reverse().flatMap(({ digest, sender, effects, transactionBcs }) => {
      if (effects.status !== "FAILURE") return [];
      const dropInputs = filters.dropId ? indexedReserveDrops(transactionBcs, this.config.packageId) : null;
      if (dropInputs && !dropInputs.includes(filters.dropId!)) return [];
      const failure = effects.executionError;
      const own = failure?.module?.name === "protocol" && normalizeSuiAddress(failure.module.package.address) === this.config.packageId;
      // A transaction can attempt several reserves. Don't attribute its abort to
      // a particular drop if any of its reserve calls may have targeted another drop.
      const reserve = own && failure?.function?.name === "reserve" && (!dropInputs || dropInputs.every((id) => id === filters.dropId));
      return [{
        digest, status: "failed" as const, sender: normalizeSuiAddress(sender.address), timestamp: effects.timestamp,
        cause: reserve ? "alloca_reserve_abort" as const : "transaction_failed" as const,
        error: (own && (!dropInputs || reserve) ? moveFailure(failure?.abortCode) : null) ?? { code: "TRANSACTION_FAILED", message: "A transaction containing a reservation request failed. Inspect the source transaction for the exact cause." },
        explorerUrl: transactionUrl(this.config.network, digest),
      }];
    });
    return { items, nextCursor: result.transactions.pageInfo.hasPreviousPage ? result.transactions.pageInfo.startCursor : null, indexCheckpoint: result.checkpoint.sequenceNumber, indexTimestamp: result.checkpoint.timestamp };
  }

}
