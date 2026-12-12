export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }

  body() {
    return { code: this.code, message: this.message, ...(this.details === undefined ? {} : { details: this.details }) };
  }
}

// Keep these numeric codes aligned with contracts/alloca/sources/protocol.move.
const aborts = {
  1: ["NOT_MERCHANT", 403, "Only the recorded merchant can perform this action."],
  2: ["DROP_INACTIVE", 409, "This drop is not accepting new reservations."],
  3: ["INVALID_DROP_STATE", 409, "This transition is not allowed in the current drop state."],
  4: ["INVALID_CONFIG", 400, "Check the drop terms, metadata length and payout address."],
  5: ["DROP_SOLD_OUT", 409, "There is no unallocated inventory. Check for expired holds awaiting cleanup."],
  6: ["PERMIT_AGENT_MISMATCH", 403, "Use the exact agent wallet authorised on the permit."],
  7: ["PERMIT_CUSTOMER_MISMATCH", 403, "The requested customer is not the permit owner."],
  8: ["PERMIT_DROP_MISMATCH", 403, "The permit is scoped to a different drop."],
  9: ["PERMIT_REVOKED", 409, "This permit has been revoked. Only the customer can create a new permit."],
  10: ["PERMIT_EXPIRED", 409, "The permit has expired according to the Sui Clock."],
  11: ["PERMIT_USAGE_EXHAUSTED", 409, "This permit has no remaining uses. Cleanup does not restore uses."],
  12: ["PRICE_LIMIT_EXCEEDED", 409, "The current drop price exceeds the permit's price ceiling."],
  13: ["ACTIVE_RESERVATION_EXISTS", 409, "The customer already has an active hold on this drop."],
  14: ["CUSTOMER_CLAIM_LIMIT_REACHED", 409, "The customer has reached this drop's purchase limit."],
  15: ["RESERVATION_NOT_FOUND", 404, "The exact reservation is not present or no longer held."],
  16: ["RESERVATION_EXPIRED", 409, "The hold has expired. Prepare an expiry-cleanup transaction instead."],
  17: ["RESERVATION_NOT_EXPIRED", 409, "The Sui Clock has not reached this reservation's expiry."],
  18: ["NOT_CUSTOMER", 403, "Only the recorded customer can perform this action."],
  19: ["PAYMENT_INSUFFICIENT", 409, "The payment is below the recorded reservation price."],
  20: ["PAYMENT_NOT_EXACT", 409, "Checkout requires the exact recorded price in SUI."],
  21: ["NO_PROCEEDS", 409, "This drop has no proceeds to withdraw."],
  22: ["EXPIRY_CLEANUP_REQUIRED", 409, "Clean up the customer's expired hold before another reservation."],
  23: ["INVALID_PERMIT", 400, "Use a separate agent address and allow at least one reservation."],
  24: ["SUPPLY_BELOW_ALLOCATED", 409, "Supply cannot be lower than sold units plus unreleased holds."],
  25: ["CAP_REDUCTION_WITH_HOLDS", 409, "The purchase cap cannot be reduced while holds are unreleased."],
  26: ["INVENTORY_INVARIANT", 500, "Inventory is inconsistent. Do not retry before inspecting the drop."],
} as const;

export type AbortCode = keyof typeof aborts;

export function rule(code: AbortCode): ApiError {
  const [name, status, message] = aborts[code];
  return new ApiError(name, status, message);
}

export function moveFailure(code: unknown) {
  return (typeof code === "string" || typeof code === "number") && Object.hasOwn(aborts, code)
    ? rule(Number(code) as AbortCode).body() : null;
}

export function chainUnavailable() {
  return new ApiError("CHAIN_UNAVAILABLE", 503, "Sui could not provide a reliable response. Retry shortly.");
}
