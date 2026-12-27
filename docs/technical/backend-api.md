# Alloca REST and MCP reference

## Common rules

- REST base path: `/api/v1`. `GET /api/health` is process liveness; `GET /api/v1/protocol` is chain readiness. The MCP endpoint is `/api/mcp`.
- Success: `{ "ok": true, "data": { ... } }`. Error: `{ "ok": false, "error": { "code": "…", "message": "…", "details": … } }`; `details` is optional. No reservation or purchase is assumed just because the HTTP request succeeded.
- All prices, quantities, counters, reservation numbers and millisecond timestamps are **decimal strings** (Move `u64`), not JS numbers. SUI amounts are in MIST (1 SUI = 1,000,000,000 MIST). Wallet and object addresses accept `0x` hex; responses use canonical 32-byte hex. Transaction digests are Sui Base58.
- Direct reads report `source: "sui_full_node"`; indexed activity reports `source: "sui_graphql_index"` and includes `indexCheckpoint` and `indexTimestamp`. Transaction reads use the Sui full node when it still serves the checkpoint and fall back to the Sui GraphQL index when the public node has pruned older transactions; the response `source` and `transaction.source` say which supplied the evidence. Permit lists discover IDs from the index but re-read current permits from the full node. Multi-object reads are not guaranteed to be one consistent snapshot. Check a digest for exact evidence.
- Pages take `limit` 1–20, default 10. Pass `nextCursor` back as `before` for numeric chain pages and `cursor` for index or wallet pages. For post-filtered pages, `items: []` with a non-null `nextCursor` does not mean the result set is exhausted.
- These are public on-chain reads and unsigned proposals; no API token or wallet credential is accepted. The signer named in a proposal is not an authenticated HTTP identity. The contract checks the actual signer. The app never signs or submits and does not custody funds or keys. The in-process request limit is a basic safeguard, not a substitute for an ingress-level distributed limit.

## Read endpoints

| Method and path | Query | Response data |
|---|---|---|
| `GET /protocol` | — | Network, package and registry IDs/links, registry drop count, Clock time |
| `GET /drops` | `before`, `limit`, `state=active\|all`, `merchant` | `items`, `nextCursor`, `registryDropCount` |
| `GET /drops/:dropId` | — | `drop` with metadata, terms, `supply`, `held`, `sold`, `available`, `proceedsMist`, state and reservation count |
| `GET /drops/:dropId/policy` | — | `policy`, including permit requirements, exact-price checkout and expiry rules |
| `GET /drops/:dropId/reservations` | `before`, `limit`, `customer` | `items` of reservation records, `nextCursor`, `clockMs` |
| `GET /drops/:dropId/reservations/:reservationNumber` | — | `reservation`, `clockMs` |
| `GET /drops/:dropId/customers/:customer` | — | Customer `purchaseCount`, nullable `activeReservation`, and `clockMs` |
| `GET /permits/:permitId` | — | `permit` with scope, expiry, price ceiling, limit, uses, remaining uses, revoked flag and status |
| `GET /permits` | `customer` required, `limit`, `cursor` | `items` of current wallet permits, `nextCursor`, index checkpoint/time and `clockMs` |
| `GET /receipts/:receiptId` | — | `receipt` (Drop, reservation, buyer, merchant, paid amount, time and original purchase digest/link if returned by the full node) |
| `GET /receipts` | `customer` required, `limit`, `cursor` | Paged owned receipt `items` and `nextCursor` |
| `GET /events` | `limit`, `cursor`, `sender`, `type` | Indexed protocol events with typed `name`, `data`, digest, event index, sender, time and explorer URL |
| `GET /rejections` | `limit`, `cursor`, `dropId` | Indexed **failed transactions that contained a call to `reserve`**, with status, diagnostic code and explorer URL |
| `GET /transactions/:digest` | — | `transaction` with `confirmed`/`failed`, digest, sender, checkpoint when available, error, decoded Alloca events and `source`. The full node is tried first; if it has pruned the checkpoint, the Sui GraphQL index supplies the same shape and both top-level `source` and `transaction.source` report `sui_graphql_index`. |

Drop states: `draft`, `active`, `paused`, `closed`. Permit states: `active`, `expired`, `exhausted`, `revoked`. Reservation states: `active`, `expired_pending_cleanup`, `expired_released`, `customer_released`, `purchased`. `held` includes `expired_pending_cleanup`. No scheduled transaction or keeper is implied. For Testnet evidence, follow the returned explorer links; localnet has no public explorer link.

A failed transaction that never reached consensus (including local wallet denial or a simulation failure) has no committed evidence and is not listed. An indexed failure with `cause: "alloca_reserve_abort"` identifies the contract's `reserve` abort; `cause: "transaction_failed"` means that a transaction including that call failed, but does not attribute the error to `reserve`. Submit or retrieve a specific digest for authoritative evidence. No rejected-attempt Move event is fabricated.

For `GET /rejections?dropId=…`, the index pages transactions by the `reserve` function, because Sui GraphQL does not allow `function` and `affectedObject` together. The API checks the actual Drop input in the indexed transaction bytes, not simply any reference to a Drop. If a transaction contains reserve calls to different drops, a scoped response does not attribute the abort to the chosen drop. Continue on a non-null cursor even if the scoped page has no matching rows.

## Coordination endpoints

POST requests use `Content-Type: application/json`. Unknown fields are rejected. All POSTs are read-only or produce unsigned data for a transaction the caller must independently choose to sign.

| Path | Body | Purpose |
|---|---|---|
| `POST /reservations/eligibility` | `{ dropId, permitId, customer, agent }` | Advisory chain read. Returns `eligible` and an error reason when a rule prevents reservation. It does not simulate or reserve. |
| `POST /reservations/prepare` | `{ dropId, permitId, customer, agent }` | Return a reservation proposal for the exact authorised agent to inspect and sign. |
| `POST /reservations/release-expired` | `{ dropId, reservationNumber, customer, signer }` | Return a permissionless expiry-cleanup proposal. |
| `POST /reservations/verify` | `{ digest, dropId, permitId, customer, agent }` | Require `ReservationCreated` and the matching authorised sender/customer/permit/drop before reporting `confirmed`. The event proves creation **then**; query the reservation for status **now**. |
| `POST /transactions/prepare` | `{ action, …fields }` | Build a proposal for one of the actions below. |

`POST /transactions/prepare` accepts these action-specific fields:

| `action` | Additional fields |
|---|---|
| `create_drop` | `signer`, `payout`, `name`, `description`, `imageUri`, `priceMist`, `supply`, `customerCap`, `holdMs` |
| `update_drop` | `signer`, `dropId`, `name`, `description`, `imageUri`, `priceMist`, `supply`, `customerCap`, `holdMs` |
| `activate_drop`, `pause_drop`, `close_drop`, `withdraw_proceeds` | `signer`, `dropId` |
| `create_permit` | `signer` (customer), `dropId`, `agent`, `expiresAtMs`, `maxPriceMist`, `usageLimit` |
| `revoke_permit` | `signer` (customer), `permitId` |
| `reserve` | `agent` (signer), `customer`, `dropId`, `permitId` |
| `release_expired` | `signer` (any), `customer`, `dropId`, `reservationNumber` |
| `release_own`, `purchase` | `signer` (customer), `dropId`, `reservationNumber` |

Drop metadata limits are 120/1,024/512 UTF-8 bytes for name, description and image URI respectively. Metadata is merchant-supplied and untrusted; the API never fetches image URLs. Checkout ignores the current Drop price and accepts the exact stored hold price. No caller-supplied price is accepted for a purchase proposal.

### Signing flow

1. Read the terms and permit. Call the prepare endpoint. Success has `status: "signature_required"`, `format: "sui_transaction_kind_bcs_base64"`, `network`, `action`, `packageId`, `expectedSigner`, `transactionKind`, and `next`. Checkout adds `lockedPriceMist` and `currency`.
2. In the caller's own wallet or agent runtime, verify the network, action, package, Move arguments and expected sender. Reconstruct using `Transaction.fromKind(transactionKind)` from `@mysten/sui/transactions`, set the expected sender and allow the signer to inspect the resulting transaction and gas. Reprepare if it is stale. A transaction **kind** does not contain a signature, gas policy, or a bound sender.
3. Sign and submit locally, never by sharing wallet credentials with Alloca. Use the returned digest with `GET /transactions/:digest`; for a reservation use `/reservations/verify` or the equivalent MCP tool call. `TRANSACTION_NOT_CONFIRMED` means the node could not find the digest, not that execution succeeded or failed. A failed execution remains `status: "failed"` with its diagnostic code; `reservationMatched: false` means there is no confirmed reservation event for the requested tuple.

Important codes: `DROP_NOT_FOUND`, `DROP_INACTIVE`, `DROP_SOLD_OUT`, `PERMIT_NOT_FOUND`, `PERMIT_REVOKED`, `PERMIT_EXPIRED`, `PERMIT_AGENT_MISMATCH`, `PERMIT_CUSTOMER_MISMATCH`, `PERMIT_DROP_MISMATCH`, `PERMIT_USAGE_EXHAUSTED`, `PRICE_LIMIT_EXCEEDED`, `ACTIVE_RESERVATION_EXISTS`, `EXPIRY_CLEANUP_REQUIRED`, `CUSTOMER_CLAIM_LIMIT_REACHED`, `RESERVATION_NOT_FOUND`, `RESERVATION_EXPIRED`, `RESERVATION_NOT_EXPIRED`, `PAYMENT_INSUFFICIENT`, `PAYMENT_NOT_EXACT`, `NOT_MERCHANT`, `NOT_CUSTOMER`, `TRANSACTION_NOT_CONFIRMED`, `TRANSACTION_EVIDENCE_MISMATCH`, `CHAIN_UNAVAILABLE`, `INDEX_UNAVAILABLE`, `RATE_LIMITED`. Rejected writes reported from chain and precheck rejections are different kinds of evidence.

## MCP Agent Gateway

Point an MCP client that supports **Streamable HTTP** at `http://127.0.0.1:3000/api/mcp` or the same path on a configured backend host. POST transmits one JSON-RPC message per request. Standalone SSE GETs and DELETE session termination are not supported: the transport is stateless. Browser origins must be same-loopback or explicitly allowed; no CORS or OAuth setup is required for a native agent client. There is no server-side signer. The TypeScript SDK client integration in [`scripts/verify-live.ts`](../../scripts/verify-live.ts) uses the same tools:

| Tool | Arguments | Semantics |
|---|---|---|
| `list_drops` | `before?`, `limit?` (int), `state?`, `merchant?` | Read registry page |
| `get_drop_details`, `get_drop_policy` | `dropId` | Read current terms or policy |
| `inspect_agent_permit` | `permitId` | Read public permit scope/status |
| `check_reservation_eligibility` | `dropId`, `permitId`, `customer`, `agent` | Read advisory verdict |
| `reserve_drop_item` | `dropId`, `permitId`, `customer`, `agent` | **Prepare only**; agent signs separately |
| `get_reservation_status` | `dropId`, `reservationNumber` | Read a reservation |
| `release_expired_reservation` | `dropId`, `reservationNumber`, `customer`, `signer` | **Prepare only**; any signer may submit |
| `get_transaction_details` | `digest`, optional `reservationRequest: { dropId, permitId, customer, agent }` | Read/verify the exact returned digest and reservation event |

### Complete MCP workflow

Use the actual nine tools in this order. The example assumes an MCP SDK client connected with Streamable HTTP (`@modelcontextprotocol/sdk@1.32.2` is pinned by this repository) and an agent runtime that owns the authorised agent signer.

1. **Connect and discover.** Connect to `/api/mcp` and call `list_drops` (`{ state: "active", limit: 5 }`). `listTools` lists the nine tools above.
2. **Read the terms.** Call `get_drop_details` and `get_drop_policy` with the chosen `dropId`.
3. **Inspect the customer's grant.** Call `inspect_agent_permit` with the customer-issued `permitId` and confirm the permit's customer, agent and drop match the request.
4. **Check eligibility (advisory).** Call `check_reservation_eligibility` with `{ dropId, permitId, customer, agent }`. A `false` verdict returns a stable error code such as `ACTIVE_RESERVATION_EXISTS`, `PERMIT_EXPIRED` or `DROP_SOLD_OUT`; no state is reserved.
5. **Prepare the hold.** Call `reserve_drop_item` with the same request. It returns `status: "signature_required"`, `expectedSigner`, and an unsigned `transactionKind`. Preparation does not reserve inventory.
6. **Sign in the agent runtime.** Reconstruct with `Transaction.fromKind(proposal.transactionKind)`, set the sender to the authorised agent, review the action/package/arguments/gas, and sign and submit with the agent's own Sui signer. Never send a key or signer to Alloca.
7. **Verify the exact result.** Call `get_transaction_details` with `{ digest, reservationRequest: { dropId, permitId, customer, agent } }`. Only `status: "confirmed"` with `reservationMatched: true` proves the requested reservation; a failed or unrelated transaction does not. Query `get_reservation_status` for the reservation's current state.
8. **Cleanup path.** For an elapsed hold, `release_expired_reservation` prepares an unsigned cleanup for any signer to submit. It does not release inventory until that transaction confirms, and it does not restore the consumed permit use.

MCP tool failures return `isError: true` with `structuredContent.error = { code, message, details? }`. Common reservation codes are `PERMIT_AGENT_MISMATCH`, `PERMIT_CUSTOMER_MISMATCH`, `PERMIT_DROP_MISMATCH`, `PERMIT_REVOKED`, `PERMIT_EXPIRED`, `PERMIT_USAGE_EXHAUSTED`, `PRICE_LIMIT_EXCEEDED`, `ACTIVE_RESERVATION_EXISTS`, `DROP_SOLD_OUT` and `CUSTOMER_CLAIM_LIMIT_REACHED`. Only the customer signs checkout; no MCP tool can spend a customer's funds.

Results have the REST envelope in `structuredContent` and a JSON text fallback. Tool schema violations return MCP parameter validation errors; backend rule failures return `isError: true` and a stable Alloca code. No tool can spend a customer's funds.
