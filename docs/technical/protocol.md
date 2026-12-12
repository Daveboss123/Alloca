# Alloca backend specification

The [product blueprint](../product/Alloca-project-blueprint.md) remains authoritative. This specification resolves implementation choices and is not a replacement for it.

## Decisions before implementation

- **Customer-owned authority, shared permit object.** The blueprint uses both “customer-owned” and “shared.” An address-owned Move object cannot be supplied and mutated by another sender. Use the explicit shared-object model in §7.3: `customer` records the sole authority to revoke; the designated agent alone can consume uses. Agent and customer addresses must be distinct to preserve the signing boundary. No transferable owner capability or signing delegation is issued.
- **Explicit cleanup; no keeper required.** A hold past `expiresAtMs` is expired but still counted in `held` until a permissionless cleanup commits. Further requests by that customer must clean up first. Cleanup and checkout both require the exact reservation number so a stale transaction cannot affect a later hold. Cleanup never replenishes permit usage.
- **Existing holds survive pause, close, permit expiry and revocation.** Pause stops new holds until resumed; close is terminal and freezes configuration. The permit governs creation, not the reservation's own deadline. The customer can still buy at the recorded price before the hold expires, release their own hold, or let it expire. With any unreleased hold, lowering the purchase cap is disallowed so a merchant cannot invalidate a previously eligible checkout. Changes in supply must always cover sold units and unreleased holds. Pausing/closing does not prevent withdrawals or cleanup.
- **Payment and payout.** Use exact `Coin<SUI>` payment in MIST. The signed checkout verifies sender, hold, expiry, agreed price and purchase cap before any state mutation. It atomically credits the Drop’s proceeds and issues a customer-owned, non-transferable receipt. The merchant chooses a fixed payout address at creation; only the recorded merchant can trigger a full withdrawal, and cannot redirect it in that transaction.
- **Rejections are failed transactions, not Move events.** Move aborts discard attempted events along with state changes. Eligibility prechecks report advisory reasons and create no chain evidence. Transaction lookup resolves submitted failures and decodes known Alloca Move aborts; recent failure discovery uses indexed `reserve` calls and may lag or omit failures that never reached consensus. No server rejection is promoted to a chain event.
- **Direct chain reads first.** A shared registry keeps ordered Drop IDs. Move tables hold active keys, purchase counts and retained reservation records without growing the serialized Drop object with each user. The Sui full node supplies objects, Clock and transaction details. The Sui GraphQL index supplies paged event history, permit discovery and recent reservation rejection discovery; its reads are tagged as indexed and never authorize a write. No database is required in this pass.
- **No signing on the application server.** REST and MCP return unsigned Sui transaction kinds with the expected signer. The owner reconstructs the transaction, sets their sender, reviews it, and signs/submits in their own wallet or agent runtime. Only matching on-chain events and/or object reads can prove a successful action. Preparing any transaction is not authentication, a reservation, a payment, or a submission.

## Move entry functions and signer

| Entry in `alloca::protocol` | Authority and result |
|---|---|
| `create_drop` | Sender becomes merchant; creates a draft shared Drop and registers it. |
| `update_drop`, `activate_drop`, `pause_drop`, `close_drop` | Recorded merchant only; changes terms or sale state. |
| `create_permit`, `revoke_permit` | Customer only for their own permit; writes no payment approval. |
| `reserve` | Exact authorised agent, customer and Drop; consumes one use and creates a numbered hold. |
| `release_expired` | Any signer, at or after expiry; returns one unit of inventory. |
| `release_own` | Exact customer, before expiry; returns one unit of inventory. |
| `purchase` | Exact customer, before expiry, with exact locked-price SUI; issues receipt. |
| `withdraw_proceeds` | Recorded merchant only; transfers the proceeds to the configured payout. |

`Registry` is shared on publish and is only mutated on Drop creation. A reservation reference is `(dropId, reservationNumber)`, not a standalone Sui object ID. Its record links the original permit, signer, customer, timestamps, terminal status and receipt ID (when bought). Lifecycle events link the same reservation reference to actual transaction digests.

## Invariants and threats

- `sold + held ≤ supply`; `held` counts unreleased rows, including those past their deadline. `available = supply - sold - held`. Changes to inventory serialize through the shared Drop.
- Each `(Drop, customer)` points to at most one unreleased hold. Competing agents and buyers are checked against the same mutable state. Only a matching active record can be settled; cleanup or purchase cannot apply twice.
- `used ≤ usageLimit`; a successful hold permanently increments usage. `purchaseCount` is independent of agent, increments only on purchase and is checked at reserve and checkout.
- Permit expiry and hold expiry use the Sui Clock (`0x6`); the first instant at `expiresAtMs` is expired. The gateway rechecks on-chain Clock for display and preflight, but its separate reads are advisory, not a consistent transaction snapshot.
- The Move type system accepts only `Coin<SUI>`; exact amount validation, sender checks and transaction atomicity protect customer and merchant funds. Wallet addresses are not unique human identities. This MVP has not received an independent audit.

## Verification plan

Move tests cover lifecycle, merchant and permit authorization, inventory/counter invariants, rejections, price locking and exact payment. Live contract checks cover successful and rejected transactions, reading failed purchase effects and unchanged state, expiry cleanup, duplicate holds and the signing boundary. HTTP tests cover input/schema validation, chain read labels, eligibility/transaction preparation, failure mapping and rate controls; an MCP SDK client verifies the real Streamable HTTP transport and tool listing/calls. Exact results and deployment evidence are recorded separately.
