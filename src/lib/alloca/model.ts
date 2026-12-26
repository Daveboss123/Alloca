import type { ProtocolEvent, ReceiptRecord, PermitRecord, DropRecord, ReservationRecord } from "./layout.ts";
import type { EventName } from "./input.ts";

export const dropStates = ["draft", "active", "paused", "closed"] as const;
export const reservationStates = ["active", "expired_released", "customer_released", "purchased"] as const;

export type ProtocolConfig = {
  network: "testnet" | "localnet";
  packageId: string;
  registryId: string;
  grpcUrl: string;
  graphqlUrl: string | null;
};

export type EventEvidence = ProtocolEvent & { digest: string; eventIndex: string; sender: string; timestamp: string | null; explorerUrl: string | null };
export type TransactionEvidence = {
  digest: string;
  status: "confirmed" | "failed";
  sender: string | null;
  checkpoint: string | null;
  error: { code: string; message: string } | null;
  events: EventEvidence[];
  explorerUrl: string | null;
  source?: "sui_full_node" | "sui_graphql_index";
};
export type Page<T> = { items: T[]; nextCursor: string | null };
export type IndexedPage<T> = Page<T> & { indexCheckpoint: string; indexTimestamp: string };
export type ReceiptEvidence = ReceiptRecord & { purchaseDigest: string | null };
export type EventFilters = { cursor?: string; limit?: number; type?: EventName; sender?: string };
export type RejectionFilters = { cursor?: string; limit?: number; dropId?: string };

export interface ProtocolReader {
  registry(): Promise<{ id: string; tableId: string; count: string }>;
  clock(): Promise<string>;
  drops(tableId: string, numbers: string[]): Promise<DropRecord[]>;
  drop(id: string): Promise<DropRecord>;
  permit(id: string): Promise<PermitRecord>;
  reservation(drop: DropRecord, number: string): Promise<ReservationRecord>;
  reservations(drop: DropRecord, numbers: string[]): Promise<ReservationRecord[]>;
  activeNumber(drop: DropRecord, customer: string): Promise<string | null>;
  purchaseCount(drop: DropRecord, customer: string): Promise<string>;
  receipt(id: string): Promise<ReceiptEvidence>;
  receipts(customer: string, limit: number, cursor?: string): Promise<Page<ReceiptEvidence>>;
  transaction(digest: string): Promise<TransactionEvidence>;
  events(filters: EventFilters): Promise<IndexedPage<EventEvidence>>;
  rejections(filters: RejectionFilters): Promise<IndexedPage<Omit<TransactionEvidence, "events" | "checkpoint"> & { timestamp: string | null; cause: "alloca_reserve_abort" | "transaction_failed" }>>;
}

export function transactionUrl(network: ProtocolConfig["network"], digest: string) {
  return network === "testnet" ? `https://suiscan.xyz/testnet/tx/${digest}` : null;
}

export function objectUrl(network: ProtocolConfig["network"], objectId: string) {
  return network === "testnet" ? `https://suiscan.xyz/testnet/object/${objectId}` : null;
}
