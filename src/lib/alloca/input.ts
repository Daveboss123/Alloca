import { isValidTransactionDigest, normalizeSuiAddress } from "@mysten/sui/utils";
import { z } from "zod";
import { ApiError } from "./errors.ts";

const zero = normalizeSuiAddress("0x0");
export const address = z.string().regex(/^0x[\da-fA-F]{1,64}$/).transform((value) => normalizeSuiAddress(value));
const nonZero = address.refine((v) => v !== zero, "Must not be the zero address");
export const digest = z.string().min(32).max(44).refine(isValidTransactionDigest, "Invalid Sui transaction digest");
export const u64 = z.string().regex(/^(0|[1-9]\d{0,19})$/).refine((v) => v.length < 20 || v <= "18446744073709551615", "Value is above u64 range");
export const positiveU64 = u64.refine((v) => v !== "0", "Must be positive");

const byteString = (max: number, min = 0) => z.string().min(min).max(max).refine((v) => new TextEncoder().encode(v).length <= max, `Maximum ${max} UTF-8 bytes`);
const pageSize = z.number().int().min(1).max(20).optional();
const querySize = z.string().regex(/^(?:[1-9]|1\d|20)$/).transform(Number).optional();
const cursor = z.string().min(1).max(512);
const activeFilter = z.enum(["active", "all"]);

export const eventNames = ["DropCreated", "DropUpdated", "DropStateChanged", "PermitCreated", "PermitRevoked", "ReservationCreated", "ReservationExpired", "ReservationReleased", "PurchaseCompleted", "ProceedsWithdrawn"] as const;
export const dropIdInput = z.strictObject({ dropId: address });
export const permitIdInput = z.strictObject({ permitId: address });
export const receiptIdInput = z.strictObject({ receiptId: address });
export const listInput = z.strictObject({ before: positiveU64.optional(), limit: pageSize, state: activeFilter.optional(), merchant: address.optional() });
export const listQuery = z.strictObject({ before: positiveU64.optional(), limit: querySize, state: activeFilter.optional(), merchant: address.optional() });
export const reserveInput = z.strictObject({ dropId: address, permitId: address, customer: address, agent: address });
export const reservationInput = z.strictObject({ dropId: address, reservationNumber: positiveU64 });
export const customerInput = z.strictObject({ dropId: address, customer: address });
export const releaseInput = z.strictObject({ ...reservationInput.shape, customer: address, signer: nonZero });
export const verifyInput = z.strictObject({ ...reserveInput.shape, digest });
export const transactionInput = z.strictObject({ digest, reservationRequest: reserveInput.optional() });
export const reservationQuery = z.strictObject({ before: positiveU64.optional(), limit: querySize, customer: address.optional() });
export const ownerQuery = z.strictObject({ cursor: cursor.optional(), limit: querySize, customer: nonZero });
export const eventsQuery = z.strictObject({ cursor: cursor.optional(), limit: querySize, type: z.enum(eventNames).optional(), sender: address.optional() });
export const rejectionsQuery = z.strictObject({ cursor: cursor.optional(), limit: querySize, dropId: address.optional() });

const terms = {
  name: byteString(120, 1), description: byteString(1024), imageUri: byteString(512),
  priceMist: positiveU64, supply: positiveU64, customerCap: positiveU64, holdMs: positiveU64,
};
const merchantAction = { signer: nonZero, dropId: address };
const customerAction = { signer: nonZero, ...reservationInput.shape };

export const proposalInput = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("create_drop"), signer: nonZero, payout: nonZero, ...terms }),
  z.strictObject({ action: z.literal("update_drop"), ...merchantAction, ...terms }),
  z.strictObject({ action: z.literal("activate_drop"), ...merchantAction }),
  z.strictObject({ action: z.literal("pause_drop"), ...merchantAction }),
  z.strictObject({ action: z.literal("close_drop"), ...merchantAction }),
  z.strictObject({ action: z.literal("withdraw_proceeds"), ...merchantAction }),
  z.strictObject({ action: z.literal("create_permit"), signer: nonZero, dropId: address, agent: nonZero, expiresAtMs: positiveU64, maxPriceMist: u64, usageLimit: positiveU64 }),
  z.strictObject({ action: z.literal("revoke_permit"), signer: nonZero, permitId: address }),
  z.strictObject({ action: z.literal("release_expired"), ...releaseInput.shape }),
  z.strictObject({ action: z.literal("release_own"), ...customerAction }),
  z.strictObject({ action: z.literal("purchase"), ...customerAction }),
  z.strictObject({ action: z.literal("reserve"), ...reserveInput.shape }),
]);

export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ApiError("INVALID_INPUT", 400, "Check the request fields.", result.error.issues.map(({ path, message }) => ({ path: path.join("."), message })));
  }
  return result.data;
}

export type ReserveInput = z.infer<typeof reserveInput>;
export type ProposalInput = z.infer<typeof proposalInput>;
export type ListInput = z.infer<typeof listInput>;
export type EventName = (typeof eventNames)[number];
