# Alloca frontend handoff

The local web application implements these surfaces. The [blueprint](../product/Alloca-project-blueprint.md) and [API reference](../technical/backend-api.md) still govern behaviour. [Signed Testnet verification](../technical/chain-evidence.md) predates the UI; the storefront and Studio ask the connected wallet to approve each new transaction.

## Landing page

| Order | Section | Composition and product rule |
|---:|---|---|
| 01 | Announcement | Quiet strip with a [verified CLAY hackathon](https://hackathon.lofitheyeti.com/) link or a link to the confirmed deployed demo. Before deployment, don't say `Live on Testnet`. |
| 02 | Navigation | Own mark and wordmark on the left; Product, How it works, How to use, Storefront, Studio, Gateway, Explorer and Security; one primary **Open app** action to `/studio` (also used on the Demo page). Merchant Studio exposes a **View demo** action back to `/demo`. Provide an accessible mobile disclosure. Only link to working destinations. |
| 03 | Hero | `Let agents reserve. Never let them take control.` Copy and CTAs on opposing rails, original pass below. Primary `Start the demo`, secondary `Open the live drop` and `Browse the Storefront` (browsing needs no wallet). Secondary `Explore how it works` jumps to the sequence. |
| 04 | Technology rail | Inset text: Sui, Move, MCP, customer-signed payment and on-chain inventory. No false partners or customer logos. |
| 05 | Premise (`#product`) | Side-by-side broad authority versus reserve-only paths, with a clear customer-payment boundary. A hold is not permission to spend. |
| 06 | How it works (`#how-it-works`) | Four numbered controls change one original stage: publish drop → grant permit → request hold → customer buys. Keep all steps reachable by keyboard and touch. |
| 07 | Feature explorer | Six labelled controls change one art/data panel: merchant rules, delegation, time limits, inventory protection, customer checkout, evidence. Reflow on mobile, not a grid of identical cards. |
| 08 | Inventory protocol | Original 12-cell sample ledger: available, held, sold and expired-awaiting-cleanup. Failed attempts stay outside inventory counts. Only confirmed cleanup returns units. |
| 09 | Proof | Offset metric tiles scoped to a verified drop via `/api/v1/protocol` and `/api/v1/drops/:dropId`. Don't infer adoption or global totals from paginated data. If unavailable, show an empty state or conspicuously labelled fictional example. |
| 10 | Yeti Flurry walkthrough (`#walkthrough`) | Evidence rail: merchant publishes, customer issues a scoped grant, MCP discovers, agent reserves, second request rejected, independent short hold expires and is cleaned up, customer buys and inspects the receipt. Disclose the short expiry test separately from the 5-minute drop. Label scenes until evidence exists. |
| 11 | Developer integration | Real TypeScript, REST/cURL and MCP tabs in one large code frame. Copy controls have feedback. Show prepare → sign with own wallet → verify; no gateway signing and no fictional SDK package. |
| 12 | Security (`#security`) | Three connected boundaries: merchant rules, customer-created grant, customer-signed payment. Include use cap, expiry, price ceiling, revocation and evidence. No unsupported audit, fraud or unique-human claims. |
| 13 | FAQ | Keyboard-accessible disclosure rows for scope, signer, status, expiry/cleanup, revocation, merchant controls, enforcement and actual testnet readiness. |
| 14 | Close | One primary action in a quiet pale panel. `Open the Testnet demo` only after verification; otherwise `View the walkthrough`. |
| 15 | Footer | Product, Studio, Storefront, Gateway, Explorer, Docs and Sui information. GitHub/social only after real project URLs are known. No placeholder legal, contact or newsletter actions. |

## Product surfaces

Paths below refer to `/api/v1` except `/api/mcp`. No new endpoint is assumed.

| Planned surface | Journey and real mapping |
|---|---|
| **Merchant Studio** `/studio` | Overview, Drops, Inventory, Reservations, Purchases, Activity, Settings. Overview includes a nine-step **Merchant quickstart** with an **Open Drops** action; `/studio#drops` opens the Drops tab. Start with `/drops?state=all&merchant=…`, `/drops/:dropId` and its `/reservations`; indexed history at `/events` and `/rejections`. Use `create_drop`, `update_drop`, `activate_drop`, `pause_drop`, `close_drop` and `withdraw_proceeds` via `/transactions/prepare`, and `/reservations/release-expired` for cleanup. Only the recorded merchant can manage a drop or withdraw; payout is fixed at creation. Settings shows the recorded payout address, not an invented edit action. |
| **Demo** `/demo` | Five live steps with role labels (customer wallet, agent wallet, no wallet), expected outcomes, persisted progress, a 60-second read-only proof path, and direct links into Storefront, Agent Workbench and Explorer. A **Before you start** setup area explains the two-wallet requirement and links to the official Sui wallet guide and faucet. Explains what is fictional. The shared header uses **Open app** → `/studio`; Studio offers **View demo** → `/demo`. |
| **How-to guide** `/guide` | Plain-language explanation of Alloca, the four objects (drop, permit, hold, receipt), the **Before you start** wallet setup, the five-moment live flow, a **Merchant quickstart**, a detailed app map, paths by wallet count, and honest limits. Linked from the site header, footer, demo and console header. |
| **Agent Workbench** `/gateway#agent-workbench` | Connect the authorised agent wallet, paste a customer permit ID, inspect scope, run advisory eligibility, prepare and sign `reserve`, then verify the exact `ReservationCreated` evidence. Uses the same `/transactions/prepare` and `/reservations/verify` routes as REST/MCP; read-only inspection works before connecting. |
| **Storefront** `/store`, `/store/:dropId` | Browse drops and policy before connection. Customer signs `create_permit` or `revoke_permit`, uses `/permits?customer=…`, `/drops/:dropId/customers/:customer` and `/drops/:dropId/reservations?customer=…`; customer alone signs `purchase` at the locked price. Permit creation is a three-stage flow: configure → **review permission** (customer, agent, drop, ceiling, expiry, uses, payment authority None) → wallet sign. An active hold shows a browser countdown based on the latest chain clock, refreshes from chain at zero, and exposes **Expired · awaiting cleanup** and **Clean up expired hold**. Read `/receipts?customer=…` and `/receipts/:receiptId` after confirmation. |
| **Agent Gateway** `/gateway` | Actual Streamable HTTP `/api/mcp`, nine tools, REST schemas, the live Agent Workbench, a four-tab copyable **Complete MCP workflow** (connect, read/prepare, sign as agent, verify/errors), documented signer boundary and example workflow. `/reservations/eligibility` is advisory, `/reservations/prepare` and `/transactions/prepare` are unsigned, `/reservations/verify` matches the evidence, and `/reservations/release-expired` prepares only. No chatbot imitation. |
| **Explorer** `/explorer` | `/protocol` package and registry, a compact **Start here** list of six verified Testnet examples (successful reservation, rejected duplicate, expiry cleanup, purchase, receipt, package publication), then Drops, Reservations, Permits, Purchases, Events, Rejections and Transactions. Query changes remount the view so shortcuts work from inside Explorer. Distinguish direct chain reads from indexed data; show index time and checkpoint when provided. Wallet denial and precheck are not committed chain rejection. Empty, missing, pending and index-unavailable are different states. |
| **Docs** `/docs` | Render the [real API and MCP reference](../technical/backend-api.md) with the complete four-tab MCP workflow, appropriate host information and evidence by verified digest. |

## Shared wallet and inventory state

Read and review exact terms, the recorded price and actual signer → `Prepared — signature required` → wallet approval and pending (retain known digest) → matching confirmation or the actionable error. `TRANSACTION_NOT_CONFIRMED` means unknown to the reader, not success or failure. Keep prior confirmed inventory pending; don't update counters or receipts optimistically. Encode amounts and timestamps as accurate decimal strings, show SUI to people and chain Clock for expiry. An empty filtered page with a next cursor is still pageable.

The FAQ and UI must say: pause/close or revocation don't silently confiscate existing valid holds; expiry doesn't itself release stock; the consumed use isn't restored; an address is not proof of a unique human. Check current live coverage in the verification record before labelling any demo.

**Build order:** tokens and static original artwork → all 15 landing sections and accessible interactions → four wallet/API/evidence surfaces → actual desktop, tablet, mobile, reduced-motion, link and signed-transaction QA. Use the [design system](alloca-design-system.md), [asset plan](asset-plan.md) and [motion brief](motion-system.md).
