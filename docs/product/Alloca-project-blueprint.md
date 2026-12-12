# Alloca
## Complete Product, Protocol, Technical and Delivery Blueprint

**Document status:** Product source of truth  
**Product name:** Alloca  
**Product category:** Merchant-controlled reservation and allocation infrastructure for human and AI-agent commerce  
**Blockchain:** Sui  
**Target network:** Sui Testnet for the hackathon MVP  
**Hackathon:** [CLAY (Code Like a Yeti)](https://hackathon.lofitheyeti.com/)  
**Primary product promise:** Let agents reserve. Never let them take control.

---

# 1. Executive summary

Alloca is a merchant-controlled reservation and allocation layer for commerce in which AI agents can discover products and reserve limited inventory on behalf of customers, without receiving permission to spend the customer's money or complete a purchase.

A customer gives a specific agent a narrowly scoped, revocable on-chain permit. The permit identifies the customer, the authorised agent, the exact drop the agent may interact with, the maximum price the customer has approved, an expiry time and a limited number of reservation attempts. The agent can use that permission to place a temporary hold. The customer remains in control of the final purchase and personally signs the payment transaction.

Merchants use Alloca to publish limited drops, configure reservation rules, manage inventory, inspect activity and withdraw proceeds. Customers use it to authorise agents, inspect and revoke permissions, review holds and complete purchases. Agents interact through a documented HTTP API and Model Context Protocol (MCP) tools. The protocol's important state transitions are enforced by Sui Move contracts rather than trusted to a web server.

The central distinction is **reservation is not purchase**. An agent may secure an opportunity for a customer, but it cannot turn that reservation into a payment or transfer of the customer's funds.

## One-sentence description

Alloca lets AI agents reserve limited merchant inventory under customer-defined rules, while merchants retain control of allocation and customers retain control of payment.

## Core message

**Let agents reserve. Never let them take control.**

Supporting message: **A hold is permission to wait, not permission to spend.**

---

# 2. The problem

AI agents are becoming capable of discovering products, monitoring availability, comparing options and acting on a customer's behalf. Limited drops, ticket releases, product launches, pre-orders and scarce inventory create a difficult trust problem:

- Customers may want an agent to act quickly when something becomes available.
- Merchants need to prevent overselling, abusive reservation loops and uncontrolled inventory allocation.
- A customer should not need to hand an agent broad wallet authority merely to secure a temporary place in a queue.
- A merchant should not have to trust an opaque agent platform to enforce reservation limits.
- A reservation should have clear terms, a verifiable owner, an expiry and a defined path to purchase or release.

Most basic storefronts are designed around a human browsing and buying directly. General-purpose agent wallet permissions can be too broad for a small task. Alloca creates a narrow intermediate permission: the agent can reserve under specified conditions, but the customer must make the purchase.

## The product thesis

The next generation of commerce will include human buyers, AI agents and automated shopping tools. These participants need a shared, enforceable reservation process. Merchants need to control scarce inventory, agents need a machine-readable way to act, and customers need to retain final authority over spending.

Alloca makes that boundary explicit and enforceable.

---

# 3. Product principles

Every product, contract and implementation decision must follow these principles:

1. **Merchant control:** The merchant owns the drop configuration, inventory, price, claim policy and proceeds.
2. **Customer control:** The customer chooses which agent is authorised, what it may reserve, and when its permission ends. The customer personally approves payment.
3. **Narrow delegation:** An agent permit applies to one customer, one agent, one drop and a clear set of limits. It is not a general wallet approval.
4. **No platform custody:** Alloca never asks customers to deposit funds or share seed phrases or private keys. The platform does not hold customer signing keys.
5. **On-chain enforcement:** Inventory coordination, permit checks, reservation state, expiry checks, purchase validation and merchant permissions must be enforced by Move contracts.
6. **Readable evidence:** Important changes emit events and can be inspected through the product and Sui Explorer.
7. **Honest expiry:** Expiration is governed by Sui's on-chain clock. Because smart contracts do not wake themselves up, expired holds must be released by an explicit permissionless transaction. The application and agent tools must make that cleanup path easy and visible.
8. **No fake functionality:** Never present simulated transactions, invented activity, fake metrics or mocked protocol responses as live functionality.
9. **Build the smallest complete product:** Prefer a coherent end-to-end flow over a large collection of unfinished features.

---

# 4. Target users and jobs to be done

## 4.1 Merchants

Merchants may run limited product drops, special releases, pre-orders, small-batch inventory or other scarce allocations.

They need to:
- Create and publish a drop.
- Set the available supply and price.
- Set reservation duration and customer purchase limits.
- Control whether the drop is active.
- See current inventory, reservations, purchases and expired holds.
- Release expired reservations when necessary.
- Withdraw collected proceeds.
- Understand which customer or authorised agent initiated an action.

## 4.2 Customers

Customers want agents to help them discover and secure products, without allowing those agents to spend their money.

They need to:
- Browse active drops and inspect their terms.
- Connect a Sui wallet.
- Create an agent permit for a selected agent and drop.
- Set a maximum permitted price, expiry and reservation allowance.
- Inspect active permits and revoke them.
- See active, expired and purchased reservations.
- Personally sign and complete a purchase.
- Inspect transaction evidence and purchase receipts.

## 4.3 AI agents and agent developers

Agents need a predictable machine interface for discovering drops, checking policies, inspecting a customer's permit, reserving inventory and checking the resulting state.

They need to:
- Discover available drops and retrieve machine-readable terms.
- Check whether a requested action is within the customer's permit.
- Request a reservation for a specific customer.
- Submit the reservation transaction using an agent-controlled signer.
- Check reservation state and retrieve transaction evidence.
- Handle rejection, expiry, revocation and sold-out conditions clearly.

An agent must never be able to alter the customer's permit limits, impersonate the customer, or pay using the customer's wallet merely because it can create a reservation.

---

# 5. Product surfaces

The MVP consists of four connected surfaces, supported by the Move protocol and agent integration layer.

## 5.1 Merchant Studio

A merchant-facing control panel.

### Required capabilities
- Connect a Sui wallet.
- Create a drop with name, description, image URI, price, supply and merchant payout address.
- Configure hold duration.
- Configure maximum successful purchases per customer.
- Activate, pause and close a drop.
- View supply, sold quantity and inventory currently held by active reservations.
- View reservations and their customer and initiating agent addresses.
- Trigger permissionless expiry cleanup for expired reservations.
- View completed purchases and transaction references.
- Withdraw proceeds from the drop's on-chain balance to the merchant wallet.

### Merchant permissions
Only the merchant address recorded on the Drop object may change merchant-controlled settings, deactivate the drop or withdraw proceeds. Anyone may call the public expiry-cleanup function for a reservation that has passed its expiry. A public cleanup call must not grant the caller access to merchant controls or funds.

## 5.2 Customer Storefront

A customer-facing discovery, permission and checkout experience.

### Required capabilities
- Browse active drops and see price, remaining supply, hold duration and claim policy.
- Open a drop details page with all important terms visible before authorising an agent.
- Connect a Sui wallet.
- Create an AgentPermit with the selected agent address, exact drop ID, expiry, maximum price and maximum reservation count.
- View all active permits and their scope.
- Revoke a permit on-chain.
- View active, expired, released and purchased reservations.
- Complete a purchase by signing a wallet transaction personally.
- View a purchase receipt and open the transaction in Sui Explorer.

### Customer safety language
The interface must make the permission boundary unmistakable. Use direct language such as:
- "This agent can reserve this drop. It cannot buy it for you."
- "Your wallet will only be asked to pay when you choose to purchase."
- "Revoking this permit prevents new reservations using it. It does not reverse a completed purchase."

Do not imply that wallet ownership proves a unique human identity.

## 5.3 Agent Gateway

A real integration layer for agents. It exposes an HTTP API and MCP tools, with clear schemas, validation and transaction evidence.

### Required capabilities
- List active drops.
- Retrieve complete drop details and reservation policy.
- Inspect an AgentPermit's owner, authorised agent, target drop, price ceiling, expiry, usage and revocation state.
- Check whether a reservation request is eligible before preparing a transaction.
- Build or coordinate a Sui transaction that reserves inventory.
- Return the transaction for signature by the authorised agent's own signer.
- Verify and report the resulting on-chain transaction and reservation state.
- Query reservation status.
- Retrieve transaction details and event evidence.
- Return structured error codes for invalid permits, revoked permits, expired permits, price-limit failures, duplicate active holds, claim-limit failures and sold-out inventory.

### Important signing boundary
The Agent Gateway must not custody agent or customer keys. It may construct a transaction, supply object IDs and arguments, simulate or validate where supported, and verify a submitted transaction. The agent runtime must sign and submit using a signer it controls. If a particular MCP host cannot provide a signer, the tool must return a transaction proposal or clearly explain the required signing step. It must not report a reservation as successful until the chain confirms it.

The gateway must not request a customer's private key, seed phrase or broad wallet approval.

## 5.4 Protocol Explorer

A transparency and inspection interface that presents actual protocol state and on-chain evidence.

### Required capabilities
- View deployed package and shared registry information.
- Browse known drops and their current on-chain state.
- Inspect permits and their limits/status where publicly readable.
- Inspect reservations and their expiry/state.
- Inspect purchases and receipts.
- View recent protocol events.
- Open source transactions in Sui Explorer.
- Distinguish current indexed information from data read directly from chain.

The explorer is not a fabricated analytics dashboard. It must use actual chain data and clearly indicate when an indexer is catching up or a field is unavailable.

---

# 6. Core commerce lifecycle

The product must support this complete lifecycle:

1. A merchant creates a Drop and configures its rules.
2. The merchant activates the Drop.
3. A customer connects a Sui wallet and reviews the Drop.
4. The customer creates an AgentPermit for a specific agent and Drop.
5. The agent discovers the Drop through the gateway.
6. The agent inspects the permit and policy.
7. The agent requests a reservation using its own authorised wallet.
8. The Move contract validates the Drop, permit, agent, price ceiling, expiry, usage limit, customer claim policy and available inventory.
9. The contract creates a time-limited reservation and updates inventory accounting atomically.
10. The customer reviews the reservation.
11. The customer personally signs a purchase transaction before the reservation expires.
12. The contract validates the reservation and payment, transfers value into the merchant's proceeds balance and creates a receipt atomically.
13. Alternatively, the reservation expires. Any participant may submit the expiry-cleanup transaction, which releases the hold and returns inventory to the available pool.
14. The customer, merchant and agent can inspect the resulting events and transaction evidence.

A reservation is not a purchase, and a successful reservation must never be represented as proof that payment has occurred.

---

# 7. Protocol and smart contract architecture

## 7.1 Network and framework

- Chain: Sui.
- MVP deployment: Sui Testnet.
- Smart contract language: Move using the current Sui Move toolchain.
- Shared mutable objects coordinate scarce inventory.
- Sui's system `Clock` object at `0x6` is the source of on-chain time for permit and reservation expiry checks.
- The frontend and agent gateway use the current official Mysten Sui TypeScript SDK and supported wallet-standard integrations. Do not rely on deprecated packages or guessed APIs. Inspect current official documentation before implementation.

Do not depend on unreleased Sui Rooms functionality. Sui Kiosk may be evaluated as a later integration, but it is not the core of this MVP. The MVP must be a real custom Sui Move protocol.

## 7.2 Recommended module boundaries

Use a clean package structure. The exact filenames may follow current Sui conventions, but the responsibilities should remain separated:

1. `registry`: creates and indexes the protocol's discoverable Drop records or emits the canonical events needed to discover them.
2. `drops`: creates and manages merchant-owned configuration represented by a shared Drop object.
3. `permissions`: creates, inspects and revokes customer-created AgentPermit objects.
4. `reservations`: validates agent requests, creates holds and performs permissionless expiry cleanup.
5. `purchases`: validates customer checkout, takes payment, updates inventory and issues receipts.
6. `events`: shared event definitions or event emission helpers, if useful within the package design.

Do not split modules unnecessarily if the current Move package layout makes a smaller structure clearer. Preserve these security boundaries and responsibilities.

## 7.3 Core on-chain objects

### A. Drop

A merchant-created shared object representing one sale or allocation.

It should contain, at minimum:
- Unique object ID.
- Merchant address.
- Human-readable name and description or metadata URI.
- Price in the chosen payment denomination.
- Total supply.
- Sold quantity.
- Quantity currently held by active reservations.
- Maximum successful purchases per customer.
- Hold duration.
- Active/paused/closed state.
- Proceeds balance for funds collected from successful purchases.
- Dynamic-field storage or an equivalent supported structure for customer reservation and per-customer purchase accounting.

The available quantity must be derived safely from supply, sold quantity and active holds. Do not allow negative inventory or overselling.

The Drop is shared because multiple users and agents must interact with the same scarce inventory. Every mutation of shared inventory must be protected by Move validation and transaction atomicity.

### B. AgentPermit

A customer-created, narrowly scoped shared object.

It should contain, at minimum:
- Unique object ID.
- Customer/owner address.
- Authorised agent address.
- Exact Drop object ID.
- Expiry timestamp.
- Maximum price accepted by the customer.
- Maximum successful reservation attempts/uses.
- Number of reservation uses consumed.
- Active/revoked state.

The permit is created by a transaction signed by the customer. The agent cannot change the authorised agent, owner, Drop, expiry, maximum price or maximum usage. Only the customer may revoke it. The protocol may update usage counters as part of a valid reservation transaction.

A permit is not a payment approval and must never hold or expose the customer's funds.

### C. Reservation

A temporary claim on one unit of a Drop's available inventory.

It should contain, at minimum:
- Customer address.
- Drop ID.
- Initiating agent address.
- Permit ID.
- Created-at timestamp.
- Expiry timestamp.
- State or a clear representation of active/expired/purchased/released lifecycle.
- Unique identifier or event correlation ID where needed.

The design must guarantee no more than one active reservation per customer per Drop, even if the customer has issued multiple permits to different agents.

Recommended storage: a dynamic field on the Drop keyed by customer address, or another Move structure that provides the same unique-per-customer-per-Drop invariant. The implementation must use a Sui-supported pattern and be tested for object ownership and access semantics.

### D. Customer purchase accounting

The Drop must maintain or be able to verify a per-customer purchase count so that the merchant's maximum successful purchases per customer applies across all permits and agents, not separately per permit.

This is distinct from an AgentPermit's usage counter:
- A valid reservation consumes one permit reservation use.
- Expiring or releasing a reservation does not restore that permit use. This prevents repeated hold cycling from bypassing a customer's approved reservation allowance.
- The Drop-level customer purchase count increments only after a successful purchase.
- The customer purchase cap is enforced at checkout, and any additional reservation policy must be explicit and consistent with the user experience.

### E. Purchase receipt

A successful purchase should produce an on-chain receipt object or another verifiable on-chain purchase record. It should identify:
- Drop ID.
- Customer address.
- Merchant address.
- Amount paid.
- Purchase timestamp.
- Reservation reference or correlation ID.
- Transaction/event evidence.

Where an owned receipt object is used, transfer it to the purchasing customer. Do not issue receipts for failed or unconfirmed transactions.

## 7.4 Reservation rules

A reservation request must be rejected unless all of the following are true:

1. The Drop exists and is active.
2. The transaction sender is the agent address authorised by the supplied AgentPermit.
3. The permit owner is the customer for whom the reservation is requested.
4. The permit targets this exact Drop.
5. The permit has not been revoked.
6. The permit has not expired according to the Sui Clock.
7. The Drop price is at or below the permit's maximum price.
8. The permit has remaining reservation uses.
9. The customer does not already have another active, unexpired reservation for this Drop.
10. The customer has not exceeded the Drop's applicable customer claim/purchase policy.
11. Inventory is available after accounting for sold items and active holds.

On success, the contract must atomically:
- Create the reservation with an expiry based on the on-chain clock and the Drop's configured hold duration.
- Increase active held inventory exactly once.
- Consume one AgentPermit reservation use.
- Emit a reservation-created event with enough information for indexing and inspection.

An agent must not be able to set an arbitrary expiry longer than the merchant's configured hold duration.

## 7.5 Expiry and inventory release

Sui Move code does not execute itself at a future timestamp. A reservation passing its expiry time does not automatically run a state mutation. This is a key implementation constraint and must not be hidden in the UI or product claims.

Implement a **permissionless expiry-cleanup function**:
- It accepts the Drop and the customer/reservation key required to locate the hold.
- It reads the Sui Clock.
- It rejects cleanup before the reservation's expiry.
- It removes or marks the reservation as expired exactly once.
- It decrements active held inventory exactly once.
- It emits a reservation-expired/released event.
- It does not restore the AgentPermit's consumed reservation use.
- It does not transfer funds, because reservation itself takes no customer payment.

Anyone may call this function after expiry. The customer interface, agent tools and merchant dashboard should expose a clear cleanup action. An optional keeper/indexer process may identify expired holds and submit cleanup transactions, but the protocol must remain safe if no keeper is running.

A new reservation attempt for a customer with an expired-but-not-yet-cleaned reservation should either perform the same safe cleanup within that transaction or require cleanup first. Choose one consistent pattern and test it. Do not count an expired hold as active after the cleanup transaction has succeeded.

## 7.6 Purchase rules

Only the customer address stored in the reservation may complete that reservation's purchase.

Checkout must validate atomically:
- The Drop is in a state that still permits checkout.
- The reservation exists and belongs to the transaction sender.
- The reservation is still active and has not expired according to Sui Clock.
- The reservation is for this Drop.
- The required price is still the agreed price or the exact price rule committed at reservation time.
- The supplied payment coin is sufficient and denominated in the correct asset.
- The customer has not exceeded the Drop's successful-purchase cap.
- The inventory and reservation counters are internally consistent.

On success, the contract must atomically:
- Accept exactly the required payment amount.
- Return any excess payment to the customer, if the payment design permits overpayment, or require exact payment. Prefer exact and clear payment behaviour.
- Remove the reservation from active holds.
- Decrease held quantity.
- Increase sold quantity.
- Increment the customer's successful-purchase count.
- Add the payment to the Drop's proceeds balance.
- Create/transfer a receipt or purchase record.
- Emit a purchase event.

On failure, Sui transaction atomicity must leave the reservation, inventory and payment state unchanged. Tests must prove this, especially for insufficient payment and expired reservations.

The agent is not the purchaser and cannot complete checkout by invoking the customer's authority. The customer personally signs the payment transaction.

## 7.7 Revocation rules

- Only the permit owner/customer may revoke an AgentPermit.
- A revoked permit cannot create new reservations.
- Revocation cannot retroactively undo a completed purchase.
- Define and implement what happens to an already-active reservation created before revocation. Recommended MVP rule: revocation blocks future reservation requests but does not silently confiscate an existing hold. The customer may separately release their own hold, or let it expire. Document the exact rule in the UI and tests.
- The agent cannot reactivate a revoked permit.

## 7.8 Merchant controls and proceeds

- Only the recorded merchant may update merchant-controlled fields.
- A merchant may pause or close a Drop to stop new reservations.
- Specify whether existing reservations remain purchasable after pause/close. Recommended rule: pausing stops new reservations but lets already-valid reservations finish until expiry; closing should have an explicit policy and must not strand customer funds. Since no funds are taken at reservation time, closing can invalidate outstanding reservations only if the protocol includes a safe release path and communicates the action.
- The merchant may withdraw only the proceeds held by that Drop.
- A withdrawal function must not let a non-merchant address withdraw or redirect merchant funds.
- Emit events for configuration updates and withdrawals.

## 7.9 Payment asset

For the MVP, use SUI as the payment asset unless the hackathon requirements or implementation audit justify a different choice. Keep the payment design simple and make the denomination visible before the customer reserves and purchases.

Do not introduce a custom token, tokenomics or multi-token complexity in the MVP.

---

# 8. Off-chain architecture and application stack

## 8.1 Frontend

- Next.js App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Current official Mysten Sui TypeScript SDK.
- Wallet Standard-compatible wallet connection and transaction signing.
- Responsive layouts for desktop and mobile.

Use current supported APIs and package versions. Before coding, inspect official docs and the existing workspace. Do not blindly copy obsolete Sui SDK examples.

## 8.2 Backend and API

Use Next.js route handlers or a small dedicated service for:
- Public drop discovery.
- Drop details and policy reads.
- Permit inspection.
- Reservation request preparation.
- Transaction verification.
- Reservation and purchase status queries.
- MCP server transport and tool definitions, if it can be implemented cleanly in the selected deployment architecture.

The backend is an orchestration and read/indexing layer. It is not the source of truth for inventory, permits, reservations, purchases or merchant authority. Those remain on-chain.

## 8.3 Agent integration

Provide both:
- A documented HTTP API with stable request/response schemas.
- An MCP server exposing the same core operations as tools.

Initial MCP tools:
1. `list_drops`
2. `get_drop_details`
3. `get_drop_policy`
4. `inspect_agent_permit`
5. `check_reservation_eligibility`
6. `reserve_drop_item`
7. `get_reservation_status`
8. `release_expired_reservation`
9. `get_transaction_details`

Tool descriptions must clearly identify whether an action is read-only, prepares a transaction, or requires an agent signer. The tool must not describe a transaction proposal as a completed reservation.

## 8.4 Indexing and database

A database such as PostgreSQL/Supabase may be used for:
- Event indexing and fast storefront queries.
- Cached drop metadata and image references.
- Search and pagination.
- Activity history projections.
- Operational health information.

However:
- Chain state remains authoritative.
- Indexed state must be rebuildable from on-chain events/objects.
- Important reads should be reconciled against Sui when correctness matters.
- Clearly label cached/indexed data and handle indexer lag.
- Do not store private keys, seed phrases or unnecessary personal information.
- Do not use the database to bypass Move validation or pretend an off-chain reservation is an on-chain one.

The MVP may begin with direct Sui reads and event subscriptions, adding persistent indexing only where the product needs it. Keep architecture simple enough to finish and demonstrate reliably.

## 8.5 Metadata and media

Drop images and richer descriptions may be stored off-chain using a durable URL or storage service. The on-chain Drop should retain a stable metadata reference and all policy-critical values. Do not place large image files directly in Move objects.

## 8.6 Deployment

- Contracts: Sui Testnet.
- Frontend: Vercel or another reliable Next.js host.
- Backend/MCP: deploy in a way compatible with the chosen MCP transport and host constraints. If the MCP server cannot run reliably as a serverless route, use a small dedicated service.
- Environment variables: separate local, testnet and production configuration.
- Never commit secrets or local wallet material.

---

# 9. Data, events and observability

Emit structured events for at least:
- Drop created.
- Drop updated.
- Drop activated/paused/closed.
- Agent permit created.
- Agent permit revoked.
- Reservation created.
- Reservation expired/released.
- Purchase completed.
- Merchant proceeds withdrawn.

Events should include the IDs and addresses needed to reconcile activity without disclosing information that is not required. The application should correlate event records with transaction digests and expose a link to Sui Explorer.

For every action shown as successful in the UI, retain a verifiable transaction digest or chain read proving the state transition. A pending wallet signature is not a confirmed action.

---

# 10. Agent API behaviour and error model

Use consistent JSON schemas with input validation and predictable output fields. The final implementation should document exact schemas in an API reference.

Every write-capable tool should identify:
- Required Drop ID and Permit ID.
- Customer and agent addresses.
- The expected signer.
- Whether it returns a transaction proposal or submits via an agent-controlled signer.
- How the caller confirms finality and reads the resulting state.

Suggested machine-readable error codes:
- `DROP_NOT_FOUND`
- `DROP_INACTIVE`
- `DROP_SOLD_OUT`
- `PERMIT_NOT_FOUND`
- `PERMIT_REVOKED`
- `PERMIT_EXPIRED`
- `PERMIT_AGENT_MISMATCH`
- `PERMIT_CUSTOMER_MISMATCH`
- `PERMIT_DROP_MISMATCH`
- `PERMIT_USAGE_EXHAUSTED`
- `PRICE_LIMIT_EXCEEDED`
- `ACTIVE_RESERVATION_EXISTS`
- `RESERVATION_NOT_FOUND`
- `RESERVATION_EXPIRED`
- `RESERVATION_NOT_EXPIRED`
- `CUSTOMER_CLAIM_LIMIT_REACHED`
- `PAYMENT_INSUFFICIENT`
- `NOT_MERCHANT`
- `NOT_CUSTOMER`
- `TRANSACTION_NOT_CONFIRMED`
- `CHAIN_UNAVAILABLE`

Error messages must explain what the caller can do next without leaking secrets or suggesting that the agent can bypass a customer approval.

---

# 11. Security and trust model

## 11.1 Assets and trust boundaries

The most important assets are:
- Merchant inventory allocation.
- Customer funds and wallet authority.
- AgentPermit scope and revocation state.
- Reservation lifecycle and expiry.
- Merchant proceeds.
- Integrity of transaction and event evidence.

The application server, indexer and agent gateway are not trusted to enforce the protocol's critical rules. Move contracts enforce those rules.

## 11.2 Threats to address

- An unauthorised agent attempts to reserve for a customer.
- An agent attempts to reserve against a different Drop or customer than the permit allows.
- An agent attempts to exceed a price ceiling or use allowance.
- A customer creates multiple permits to bypass the one-active-hold rule.
- Two agents race to reserve the same customer's allocation.
- Multiple customers race for the final available item.
- A caller tries to clean up a reservation before its expiry.
- A caller tries to expire or purchase a reservation more than once.
- A revoked or expired permit is reused.
- A customer attempts to purchase after reservation expiry.
- A user supplies insufficient or incorrect payment.
- A non-merchant attempts to modify a Drop or withdraw funds.
- An indexer or frontend reports stale or fabricated state.
- An agent gateway attempts to obtain or misuse a customer's signing authority.

## 11.3 Security requirements

- Critical validation must be on-chain.
- Shared object mutations must maintain inventory invariants.
- Expiry must use the on-chain Clock, never a client-provided timestamp.
- Merchant and customer authorisation must compare the actual transaction sender against stored addresses.
- Transaction failure must roll back all related state changes.
- Permissionless cleanup must be idempotent or fail safely when already completed.
- Do not use a server-held admin key to perform customer or merchant actions.
- Do not store private keys or seed phrases in the app or database.
- Validate all external API and MCP inputs.
- Add rate limiting and abuse controls to public read endpoints where appropriate, without making the backend authoritative for protocol permissions.
- Document known limitations and do not claim an audit unless an independent audit has actually occurred.

## 11.4 Identity limitation

A Sui address is a wallet address, not proof of one unique human. The MVP can enforce per-address limits. It must not claim complete Sybil resistance or guarantee one-person-one-claim without a separate identity mechanism.

---

# 12. MVP scope and explicit exclusions

## In scope
- Sui Move reservation protocol.
- Merchant-created Drops.
- Customer-created scoped AgentPermits.
- Agent reservation flow.
- One active reservation per customer per Drop.
- On-chain expiry and permissionless cleanup.
- Customer-authorised purchase.
- Merchant proceeds balance and withdrawal.
- Wallet-connected merchant and customer interfaces.
- HTTP API and MCP tools.
- Real Sui Testnet deployment.
- Event/indexer-backed activity and protocol inspection.
- Test coverage for security and inventory invariants.

## Out of scope for the MVP
- General NFT marketplace.
- Custom token or tokenomics.
- Agent-controlled customer purchases.
- Customer deposit or custodial wallet system.
- Broad autonomous wallet permissions.
- Multi-chain support.
- Complex auctions, bidding or dynamic pricing.
- Fiat payment processing.
- Full merchant ERP, shipping or fulfilment management.
- Unreleased Sui services or speculative dependencies.
- Sui Kiosk as a required core dependency.
- Claims of unique-human identity or complete Sybil prevention.
- Fake AI chat interfaces that merely simulate agent actions.

A later integration may connect Drops to other Sui commerce standards, but it must not compromise the simple permission boundary or the MVP's delivery.

---

# 13. Recommended demonstration scenario

Use one clear fictional limited drop to demonstrate the complete product. The previous proposed demo identity is **Yeti Flurry Collection**. This is sample content and should be replaced if a stronger original brand concept is developed.

Suggested demo configuration:
- Drop: Yeti Flurry Collection.
- Supply: 12 units.
- Price: a fixed SUI amount chosen and funded on Testnet.
- Hold duration: 5 minutes.
- Maximum successful purchases per customer: 1.
- Agent permit: one authorised reservation use, one customer, one agent, this Drop only, a clear price ceiling and short expiry.

## Demo sequence

1. **Merchant publishes:** Connect the merchant wallet, create the Drop, set its rules and activate it. Show the shared on-chain object and the inventory count.
2. **Customer authorises:** Connect a separate customer wallet and create a narrowly scoped AgentPermit. Show the precise restrictions before signing.
3. **Agent discovers:** Use a real MCP client or API integration to list Drops, read the policy and inspect the permit.
4. **Agent reserves:** The authorised agent wallet signs and submits a reservation transaction. Show the confirmed transaction and the held inventory count.
5. **Attempted misuse is rejected:** Demonstrate a second agent or mismatched request being rejected by the contract. Do not fake this with frontend validation alone.
6. **Expiry works:** Use a separate test customer/permit to create a hold, wait for the actual testnet expiry or use a shorter dedicated test configuration, then submit permissionless cleanup. Show that held inventory is released and the permit use is not restored.
7. **Customer buys:** The first customer reviews the active reservation and personally signs the purchase transaction.
8. **Receipt and evidence:** Show the receipt, merchant proceeds balance, customer purchase history and Sui Explorer transaction.
9. **Merchant withdraws:** Demonstrate the merchant-only withdrawal if time and testnet funds allow.

Never manipulate timestamps or alter UI state to make the expiry appear real. For a shorter demo, configure a dedicated short-duration drop and disclose the configured duration.

---

# 14. Testing and acceptance criteria

The product is not complete merely because the interface renders. The following behaviours must be implemented and tested.

## 14.1 Move unit and integration tests

### Drop and merchant controls
- Merchant can create a Drop.
- Non-merchant cannot create or mutate a Drop on behalf of another merchant.
- Non-merchant cannot pause, close or change price/supply rules.
- Non-merchant cannot withdraw proceeds.
- Merchant can activate, pause and close according to defined lifecycle rules.

### AgentPermit
- Customer can create a permit for a chosen agent and Drop.
- Permit stores the correct customer, agent, Drop, expiry, price cap and usage allowance.
- Wrong agent cannot use the permit.
- Wrong customer or Drop cannot be substituted.
- Expired permit is rejected.
- Revoked permit is rejected.
- Agent cannot change its own permit limits or reactivate it.
- Usage allowance is enforced and cannot be reset by expiry cleanup.

### Reservations
- Valid authorised agent can reserve when inventory is available.
- An unauthorised agent is rejected.
- Agent cannot exceed the maximum price.
- Agent cannot exceed the permit's usage allowance.
- Customer cannot hold two active reservations for the same Drop, including through different permits/agents.
- Different customers can reserve different available units.
- Inventory cannot be over-reserved.
- A second attempt for a sold-out Drop is rejected.
- A reservation cannot be cleaned up before expiry.
- An expired reservation can be cleaned by any caller.
- Cleanup releases held inventory exactly once.
- Cleanup does not restore permit usage.
- Duplicate cleanup cannot decrement inventory twice.
- A customer may reserve again only after the previous reservation is properly released/cleaned and their permit/policy still allows it.

### Purchase and payment
- Only the reservation's customer can purchase.
- Purchase before expiry succeeds with sufficient payment.
- Purchase after expiry fails.
- Insufficient payment fails without changing reservation, inventory, proceeds or purchase count.
- Successful purchase removes the hold, increments sold quantity and customer purchase count exactly once.
- Successful purchase credits merchant proceeds exactly once.
- A second purchase attempt using the same reservation fails.
- Customer purchase limit is enforced across multiple permits and agents.
- Payment denomination and amount are checked.
- Any change/refund behaviour is explicit and tested if overpayment is accepted.

### Concurrency and invariants
- Multiple independent customers racing for the final item cannot oversell supply.
- Two agents racing to reserve for the same customer cannot create two active holds.
- All counters remain internally consistent across reserve, expire, purchase and close flows.
- Failed transactions leave no partial state mutation.

## 14.2 Frontend acceptance

- Wallet connection works with supported Sui wallets.
- Merchant and customer roles are derived from connected wallet and on-chain state, not client-only flags.
- Drop terms and permission limits are visible before a wallet signature.
- UI distinguishes transaction proposal, wallet-signing, pending, success and failure states.
- UI does not show success until transaction confirmation is verified.
- Revocation state and reservation expiry are refreshed from chain/indexed data.
- Explorer links point to real transaction digests and the correct network.
- All four product surfaces are connected to real data.

## 14.3 Agent acceptance

- MCP server can be connected by a real MCP client.
- Read tools return current Drop, policy and permit data.
- Write tool explains required signer and returns a transaction proposal or invokes an explicitly configured agent-owned signer.
- Reservation is confirmed on-chain before the tool reports success.
- Error codes are stable and machine-readable.
- Agent cannot spend customer funds or change customer permit restrictions.

## 14.4 Evidence required before claiming completion

The final project report must provide:
- Move package build output.
- Move test results.
- Testnet package ID and deployment transaction.
- Shared object IDs for registry and demo Drop(s).
- Example AgentPermit and reservation IDs.
- Example successful and rejected transaction digests.
- Example expiry cleanup transaction.
- Example customer purchase and receipt evidence.
- Frontend deployment URL.
- MCP endpoint and successful connection evidence.
- Known limitations and any tests not completed.

Do not claim that the protocol is audited, production-ready or fully secure merely because the listed tests pass.

---

# 15. Delivery plan and implementation order

The implementation must proceed in dependency order. Do not build a polished dashboard around a protocol that has not been proven.

## Phase 0: Workspace and toolchain audit
- Inspect the existing repository and installed tools.
- Confirm Sui CLI and current Move toolchain.
- Confirm Node.js and package manager versions.
- Inspect current official Sui documentation and wallet SDK guidance.
- Identify any existing code that can be safely reused.
- Record setup and deployment requirements.
- Do not overwrite user files or silently replace working configuration.

**Deliverable:** workspace audit and implementation plan.

## Phase 1: Protocol specification
- Finalise object fields and ownership/shared-object model.
- Define every public entry function and sender restriction.
- Define inventory invariants and customer purchase accounting.
- Define exact expiry cleanup semantics.
- Define pause/close behaviour for outstanding reservations.
- Define payment and proceeds withdrawal model.
- Write threat model and test matrix.

**Deliverable:** technical architecture and Move interface specification.

## Phase 2: Move implementation and tests
- Implement registry/drop, permits, reservations, purchases and events.
- Build after each module.
- Add unit tests for valid and invalid transitions.
- Add concurrency/invariant-focused tests where supported.
- Resolve failures before frontend work depends on the package.

**Deliverable:** compiling Move package and passing test suite.

## Phase 3: Testnet deployment and transaction scripts
- Publish package to Sui Testnet.
- Create shared registry/config objects as needed.
- Create a demo merchant and Drop.
- Record package ID and object IDs in environment/config documentation.
- Verify public reads and write transactions against deployed contracts.

**Deliverable:** reproducible Testnet deployment and evidence.

## Phase 4: Customer and merchant applications
- Implement wallet connection and network checks.
- Build Merchant Studio flows against live contract functions.
- Build Customer Storefront, permits, reservation history and checkout.
- Add clear pending/success/error states.
- Verify all displayed values against chain or traceable indexer data.

**Deliverable:** usable merchant and customer journeys.

## Phase 5: Agent Gateway and MCP
- Implement API schemas and validation.
- Implement read-only discovery and policy tools.
- Implement permit inspection.
- Implement transaction preparation and agent-owned signing boundary.
- Implement transaction verification and status queries.
- Connect a real MCP client and complete the end-to-end agent reservation.

**Deliverable:** real agent integration with on-chain evidence.

## Phase 6: Protocol Explorer and indexing
- Index canonical events or implement reliable direct reads.
- Build Drop, permit, reservation, purchase and event views.
- Add explorer transaction links.
- Surface indexer lag and unavailable data honestly.

**Deliverable:** inspectable protocol activity.

## Phase 7: Product polish, security review and demo
- Complete end-to-end acceptance tests.
- Run through all failure paths.
- Check responsive behaviour and accessibility.
- Review permission language and transaction prompts.
- Verify no fake data remains in production/demo flows.
- Prepare demo script and capture real transactions.
- Document limitations; do not overstate audit status.

**Deliverable:** coherent deployed MVP, evidence package and honest demo.

---

# 16. Interface and experience requirements

The full visual direction and implementation instructions are supplied separately in **Prompt 1: Alloca, AgentMail-level visual direction and complete frontend build**. That prompt should be used together with this blueprint, not instead of it.

This blueprint defines product behaviour and technical truth. Prompt 1 defines the visual research, design language, website composition, motion direction and frontend build requirements.

The application must still prioritise:
- Clear differences between merchant, customer and agent capabilities.
- Clear presentation of Drop terms and permit boundaries.
- Visible distinction between reservation and purchase.
- Clear inventory states: available, held, sold and expired/released.
- Unambiguous wallet-signing and transaction-confirmation states.
- Accessible keyboard navigation, readable contrast and reduced-motion support.
- Responsive layouts that remain usable on smaller screens.

Do not add decorative motion or visual effects that obscure transaction state or make the application feel slower.

---

# 17. Product language and terminology

Use consistent terms throughout the UI, API and documentation:

| Term | Meaning |
|---|---|
| Drop | A merchant-created allocation of a product or limited inventory. |
| AgentPermit | A customer-created, scoped permission allowing one agent to reserve one Drop under defined limits. |
| Reservation / Hold | A temporary allocation of one unit for a customer. It is not a purchase. |
| Expiry cleanup | A permissionless on-chain transaction that releases an expired hold and restores inventory availability. |
| Purchase | A customer-signed transaction that pays for the reserved item. |
| Receipt | Verifiable evidence of a completed purchase. |
| Merchant proceeds | Funds collected by a Drop and withdrawable by its merchant. |

Avoid using "claim" as if a reservation automatically means the item has been purchased. In the product, clearly distinguish **reserve**, **release**, **expire** and **purchase**.

---

# 18. Operational requirements and project hygiene

- Keep the product blueprint as the authoritative source of truth at `docs/product/Alloca-project-blueprint.md`.
- Keep visual direction and design decisions in separate documents under `docs/design/`.
- Keep Move architecture and deployment details under `docs/technical/`.
- Maintain a current README with setup, environment variables, local development, contract build/test, Testnet deployment and demo steps.
- Maintain `.env.example` with placeholder values only.
- Do not commit private keys, seed phrases, wallet files or real credentials.
- Use clear TypeScript types and runtime validation at API boundaries.
- Keep package versions compatible and documented.
- Keep code modular but avoid unnecessary abstraction.
- Do not introduce dependencies without a clear need.
- Record important decisions and deviations from this blueprint.
- If implementation reveals a genuine protocol flaw or conflict, stop and document the issue, its impact and the proposed correction before changing a core product rule.

---

# 19. Final definition of done

Alloca is ready for hackathon demonstration when all of the following are true:

1. A merchant can create and activate a real Drop on Sui Testnet.
2. A customer can create a real, narrowly scoped AgentPermit on-chain.
3. A real agent integration can discover the Drop and inspect the permit.
4. The authorised agent can reserve inventory using its own signer.
5. The Move protocol rejects unauthorised, expired, revoked, over-limit and invalid requests.
6. The protocol enforces one active hold per customer per Drop and prevents overselling.
7. Expired reservations can be permissionlessly cleaned up, releasing inventory exactly once.
8. The customer can personally sign and complete the purchase.
9. The merchant receives proceeds into the controlled on-chain balance and can withdraw them.
10. The app shows real state and transaction evidence across Merchant Studio, Customer Storefront, Agent Gateway and Protocol Explorer.
11. The required Move, frontend and agent acceptance tests pass, with limitations reported honestly.
12. The demo can be repeated using documented Testnet setup and real wallets/transactions.

The success of this project is not measured by how many features or animations it contains. It is measured by whether it proves one important capability clearly and safely: **an agent can reserve on a customer's behalf without being given the power to spend the customer's money.**

---

# Appendix A: Decisions the implementation agent must not silently change

- Sui Move is the core protocol, not an optional integration.
- Sui Testnet is the hackathon target network.
- The Drop is shared so inventory allocation is coordinated on-chain.
- Agent permits are narrow, customer-created and revocable.
- The agent can reserve, but cannot complete the customer's purchase.
- Customer payment is signed by the customer.
- The platform never takes custody of customer or agent private keys.
- A customer can have at most one active reservation per Drop, even across multiple agent permits.
- A valid reservation consumes permit usage; expiry cleanup does not restore that usage.
- Drop-level successful-purchase limits are tracked per customer across permits and agents.
- Expiry uses Sui Clock and inventory is released through an explicit permissionless cleanup transaction.
- Move transaction atomicity must protect payment and inventory state.
- No fake transaction confirmations, fake analytics or simulated agent actions in the final product.
- No dependency on unreleased Sui Rooms; Sui Kiosk is optional future work only.
- No custom token, tokenomics, general NFT marketplace or multi-chain scope in the MVP.

# Appendix B: Brand and naming direction

Alloca is the approved product name for the CLAY hackathon build. Use **Alloca** in product copy and documentation and `alloca` where tooling requires a machine identifier. Do not rename packages, IDs or project files based on an unapproved suggestion.

Possible public-facing names to evaluate:
- **Holdline**: communicates a controlled boundary between reservation and purchase; concise and product-like.
- **Claimrail**: suggests infrastructure for controlled claims and allocations; strong protocol/product feel.
- **Holdmark**: suggests a verifiable mark or commitment around reserved inventory.
- **Allot**: short and direct, focused on fair allocation; may be harder to own as a brand because it is a common word.
- **Holdstate**: technical and descriptive, with an infrastructure feel.
- **Claimlane**: clear and approachable, focused on a controlled path from reservation to purchase.
- **Slotkeeper**: understandable and memorable, though more utilitarian.
- **Heldwell**: softer consumer-facing name with a reservation association.
- **Reservepoint**: descriptive and trustworthy, but less distinctive.
- **Holdcraft**: suggests deliberate reservation tooling, with a more crafted brand tone.

These are creative suggestions, not confirmed available trademarks, company names, domains, package names or social handles. Check domain, trademark, company registry, app-store, GitHub and social-handle availability before committing to one.
