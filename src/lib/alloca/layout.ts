import { bcs } from "@mysten/sui/bcs";

// Move BCS layouts. Order is the declaration order in protocol.move, not JSON field order.
const id = bcs.Address;
const u64 = bcs.u64();
const u8 = bcs.u8();
const table = bcs.struct("Table", { id, size: u64 });
export const clockLayout = bcs.struct("Clock", { id, timestampMs: u64 });
export const registryLayout = bcs.struct("Registry", { id, drops: table });
export const dropLayout = bcs.struct("Drop", {
  id, merchant: id, payout: id, name: bcs.string(), description: bcs.string(), imageUri: bcs.string(),
  priceMist: u64, supply: u64, sold: u64, held: u64, customerCap: u64, holdMs: u64,
  state: u8, proceedsMist: u64, activeHolds: table, reservations: table, purchases: table,
});
export const permitLayout = bcs.struct("AgentPermit", {
  id, customer: id, agent: id, dropId: id, expiresAtMs: u64, maxPriceMist: u64, usageLimit: u64,
  used: u64, revoked: bcs.bool(),
});
export const reservationLayout = bcs.struct("Reservation", {
  reservationNumber: u64, customer: id, dropId: id, agent: id, permitId: id, createdAtMs: u64,
  expiresAtMs: u64, priceMist: u64, state: u8, settledAtMs: bcs.option(u64), receiptId: bcs.option(id),
});
export const receiptLayout = bcs.struct("Receipt", {
  id, dropId: id, reservationNumber: u64, customer: id, merchant: id, amountMist: u64, purchasedAtMs: u64,
});

const reservationKey = { dropId: id, reservationNumber: u64 };
export const eventLayouts = {
  DropCreated: bcs.struct("DropCreated", { dropId: id, merchant: id, payout: id, sequence: u64 }),
  DropUpdated: bcs.struct("DropUpdated", { dropId: id, merchant: id, priceMist: u64, supply: u64, customerCap: u64, holdMs: u64 }),
  DropStateChanged: bcs.struct("DropStateChanged", { dropId: id, merchant: id, previousState: u8, state: u8 }),
  PermitCreated: bcs.struct("PermitCreated", { permitId: id, dropId: id, customer: id, agent: id, expiresAtMs: u64, maxPriceMist: u64, usageLimit: u64 }),
  PermitRevoked: bcs.struct("PermitRevoked", { permitId: id, dropId: id, customer: id }),
  ReservationCreated: bcs.struct("ReservationCreated", { ...reservationKey, customer: id, agent: id, permitId: id, createdAtMs: u64, expiresAtMs: u64, priceMist: u64 }),
  ReservationExpired: bcs.struct("ReservationExpired", { ...reservationKey, customer: id, releasedBy: id, releasedAtMs: u64 }),
  ReservationReleased: bcs.struct("ReservationReleased", { ...reservationKey, customer: id, releasedAtMs: u64 }),
  PurchaseCompleted: bcs.struct("PurchaseCompleted", { ...reservationKey, receiptId: id, customer: id, merchant: id, amountMist: u64, purchasedAtMs: u64 }),
  ProceedsWithdrawn: bcs.struct("ProceedsWithdrawn", { dropId: id, merchant: id, payout: id, amountMist: u64 }),
};

export type DropRecord = ReturnType<typeof dropLayout.parse>;
export type PermitRecord = ReturnType<typeof permitLayout.parse>;
export type ReservationRecord = ReturnType<typeof reservationLayout.parse>;
export type ReceiptRecord = ReturnType<typeof receiptLayout.parse>;
export type EventData = { [K in keyof typeof eventLayouts]: ReturnType<(typeof eventLayouts)[K]["parse"]> };
export type ProtocolEvent = { [K in keyof EventData]: { name: K; data: EventData[K] } }[keyof EventData];
