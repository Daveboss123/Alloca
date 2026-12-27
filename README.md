# Alloca

**Let agents reserve limited inventory under rules a customer sets — while only the customer can pay.**

![Alloca landing page: “Let agents reserve. Keep payment yours.”](docs/media/landing-hero.png)

Alloca is a Sui reservation protocol for agent-assisted commerce. A customer gives one AI agent a narrow, revocable on-chain permission to hold an item from one merchant drop. The agent can reserve a unit. It cannot sign checkout, move the customer’s SUI, or complete the purchase.

**[Open the live app](https://alloca-app.vercel.app).** Choose Merchant Studio to create a drop, the Storefront to browse, or the Agent Gateway to inspect the MCP integration. Test SUI only. Not audited.

First time here? Start with **[How to use Alloca](https://alloca-app.vercel.app/guide)**, or follow the five-step **[live demo](https://alloca-app.vercel.app/demo)**. A live hold and purchase needs two distinct Sui Testnet wallets; the recorded evidence can be inspected without a wallet.

Built for the **[CLAY (Code Like a Yeti) hackathon](https://hackathon.lofitheyeti.com/)**.

## The problem

AI agents are getting good at watching availability and acting quickly. But giving an agent a wallet or card to perform one small reservation is broad authority for a narrow job.

A merchant also needs enforceable limits: no overselling, no repeated holds, a defined hold window and a clear price ceiling. A customer needs to know that the agent can wait in line, but cannot spend their money.

Alloca makes that boundary explicit in a Sui Move contract. The permit is not a payment approval. A reservation is not a purchase. A wallet address is not proof of a unique human.

## How it works

1. **Publish a drop.** A merchant connects a Sui Testnet wallet and sets the name, description, price, supply, hold window, purchase limit and payout address. The merchant signs and activates the drop in **Merchant Studio**.
2. **Grant one agent a permit.** A customer opens the drop, chooses one agent address, and sets a maximum price, expiry and usage limit. The review screen shows the **customer, agent, drop, price ceiling, expiry, uses and Payment authority: None** before the wallet request.
3. **Reserve one unit.** The authorised agent signs a reservation with its own wallet — through the browser **Agent Workbench** or an external MCP/REST client. Move checks the permit, stock, existing customer hold and claim limit, then creates a numbered hold and consumes one permit use. No SUI payment moves.
4. **Pay as the customer.** Only the customer can sign the exact locked price before the hold expires. On confirmation, the drop updates inventory, credits the merchant’s proceeds and issues a customer-owned receipt. If the hold expires, anyone can submit a permissionless cleanup transaction; cleanup returns stock but does not restore the consumed permit use.

## How Alloca uses Sui

| Sui / Move piece | What it does in Alloca |
|---|---|
| **`alloca::protocol` Move package** | Creates drops, permits, numbered holds, purchases and receipts. Enforces merchant authority, the designated agent, customer checkout, price ceilings, usage limits and shared inventory. |
| **Shared `Drop` object** | Coordinates supply, held stock, sold stock, customer purchase counts, reservation records and merchant proceeds. `sold + held ≤ supply` is enforced on chain. |
| **Shared `AgentPermit` object** | Binds one customer, one agent and one drop with an expiry, maximum price and usage limit. Only the customer can revoke it. |
| **Sui Clock (`0x6`)** | Governs permit and reservation expiry. An elapsed hold is still counted as held until an explicit cleanup transaction confirms. |
| **Wallet Standard + Sui dApp Kit** | Customers and agents review and sign in their own wallets. Alloca never holds a key, asks for a seed phrase, or signs on the server. |
| **REST + Streamable HTTP MCP** | A real agent integration with nine tools. The gateway returns public reads and unsigned transaction proposals; the agent runtime must sign, submit and verify the exact scope. |

The merchant can pause or close new reservations, but that does not cancel an existing valid hold. Revoking a permit also blocks only future holds; the customer can still complete a hold that already exists. These rules are enforced by the contract, not by the website.

## Deployed on Sui Testnet

| Item | Public reference |
|---|---|
| Network | Sui Testnet |
| Package | [`0x5a33759870d94b6302aedf61d8315ca963cfed672feec3fc37571cf5925392ee`](https://suiscan.xyz/testnet/object/0x5a33759870d94b6302aedf61d8315ca963cfed672feec3fc37571cf5925392ee) |
| Registry | [`0xa65c734aab5142f9a1c6158afeeb99f0ad08d64f7a0c846c4c59332f6fc53e34`](https://suiscan.xyz/testnet/object/0xa65c734aab5142f9a1c6158afeeb99f0ad08d64f7a0c846c4c59332f6fc53e34) |
| Publication transaction | [`6XKxZgVYwPznrKmp99rPgQiiTSK7WZJve7VaKW41iGBx`](https://suiscan.xyz/testnet/tx/6XKxZgVYwPznrKmp99rPgQiiTSK7WZJve7VaKW41iGBx) |
| Main fictional drop | [`0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225`](https://suiscan.xyz/testnet/object/0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225) |

The recorded Testnet lifecycle includes drop creation and activation, a scoped permit, a successful reservation, a rejected duplicate, a committed underpayment rejection, a customer-signed purchase, a receipt, merchant withdrawal and permissionless expiry cleanup. [Signed chain evidence](docs/technical/chain-evidence.md) lists the transactions. The **Start here** shortcuts in [Protocol Explorer](https://alloca-app.vercel.app/explorer) open the same public evidence without a wallet.

## Try it

- **Live product:** [alloca-app.vercel.app](https://alloca-app.vercel.app) — create a drop in Merchant Studio, browse the Storefront, or inspect an agent integration.
- **How to use Alloca:** [alloca-app.vercel.app/guide](https://alloca-app.vercel.app/guide) — the full product explained in plain language, including the two-wallet setup.
- **Live demo:** [alloca-app.vercel.app/demo](https://alloca-app.vercel.app/demo) — five role-labelled steps from permit to receipt. The first and last steps need no wallet. The full live run needs **two different Sui Testnet wallets** (customer and agent) and a little Testnet SUI for gas.
- **Agent Gateway:** [alloca-app.vercel.app/gateway](https://alloca-app.vercel.app/gateway) — try the REST API, inspect the nine MCP tools, or use the browser Agent Workbench.
- **Protocol Explorer:** [alloca-app.vercel.app/explorer](https://alloca-app.vercel.app/explorer) — receipts, transactions, permits, holds, events and committed rejections.
- **API docs:** [alloca-app.vercel.app/docs](https://alloca-app.vercel.app/docs) — REST routes, the MCP workflow and the signing boundary.

Need a wallet? Use official **Sui wallet discovery** at [sui.io/get-started](https://www.sui.io/get-started) and fund Testnet accounts from the official [Sui Testnet faucet](https://faucet.sui.io/). Alloca never asks for a seed phrase or private key.

The one-wallet browser-wallet flow — permit grant and revoke with a real extension — is confirmed on Testnet. The full two-wallet hold-and-purchase browser run is documented as a manual checklist in [manual browser-wallet QA](docs/technical/manual-browser-wallet-qa.md).

## What it doesn’t do

Alloca does not custody customer funds, hold signing keys, or sign for an agent. It is not an AI agent, a shop, a payment processor or an escrow service. A confirmed reservation does not mean payment happened; only a confirmed purchase issues a receipt.

The Yeti Flurry Collection is fictional sample inventory. Testnet SUI has no real value. This release is not intended for mainnet funds and has **not been independently audited**. Permit and hold expiry are based on the Sui Clock, but a smart contract cannot wake itself up: inventory returns only after an explicit cleanup transaction. Address-based limits are not proof that a wallet belongs to a unique person.

## What’s next

1. **Complete the two-wallet browser QA run.** One customer wallet grants a permit, a distinct agent wallet signs a hold, and the customer purchases before expiry. Record the public permit, reservation and receipt evidence.
2. **Independent security review, then mainnet readiness.** Real funds need review of the Move package and the transaction boundary before any production deployment.
3. **One merchant pilot.** A small, real limited drop with a merchant who cares about enforceable holds, measured on whether the reservation flow reduces overselling and checkout disputes.
4. **Agent integrations.** A small SDK wrapper and clearer MCP examples for agent runtimes, without taking custody of an agent or customer signer.
5. **Operational hardening.** Shared rate limiting, monitoring, index-lag handling and cleanup tooling before exposing the service beyond Testnet.

## Build and test

<details>
<summary>Optional developer setup — skip this if you’re using the live app</summary>

You need Node.js 24 and npm. The Move package can also be built with the current official Sui CLI; no browser wallet is needed for the unit tests.

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Set `ALLOCA_PACKAGE_ID` and `ALLOCA_REGISTRY_ID` in `.env.local` to the public package and registry above. The backend then reads Sui Testnet and returns `BACKEND_NOT_CONFIGURED` if those values are missing — it never invents demo data.

```powershell
npm test
npm run typecheck
npm run build
sui move -p contracts/alloca build
sui move -p contracts/alloca test
```

The current checks are **18 automated tests**, **typecheck**, a production **Next.js build**, the browser smoke suite and the previously recorded **33 Move tests**. The browser suite checks the landing page, Storefront, Merchant Studio quickstart, Agent Gateway MCP workflow, Explorer shortcuts, Guide and Demo at desktop and mobile widths.

For a disposable full lifecycle check against Testnet, use:

```powershell
$env:ALLOCA_ALLOW_TEST_TRANSACTIONS = "1"
$env:ALLOCA_API_URL = "http://127.0.0.1:3000"
npm run test:live
```

The live verifier creates disposable wallets, uses free Testnet SUI and prints public evidence only. Never put a wallet key or seed phrase in the app or repository.

</details>

## Docs

[Product blueprint](docs/product/Alloca-project-blueprint.md) · [Protocol and trust model](docs/technical/protocol.md) · [REST and MCP reference](docs/technical/backend-api.md) · [Backend verification](docs/technical/backend-verification.md) · [Chain evidence](docs/technical/chain-evidence.md) · [Frontend QA](docs/design/frontend-qa.md) · [Manual browser-wallet QA](docs/technical/manual-browser-wallet-qa.md) · [Deployment](docs/technical/deployment.md)
