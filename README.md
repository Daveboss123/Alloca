# Alloca

Alloca is a Sui reservation protocol for the [CLAY (Code Like a Yeti) hackathon](https://hackathon.lofitheyeti.com/). Agents can reserve inventory under a narrowly scoped permission. Only the customer can sign and pay for the order.

Alloca includes the **Testnet-verified backend and a deployed web application**: the Move package, Next.js REST and MCP gateway, public landing page, Merchant Studio, Customer Storefront, Agent Gateway (including a browser Agent Workbench), Protocol Explorer and a plain-language how-to-use guide. The site is live at **https://alloca-app.vercel.app**. The Move package is public. The protocol is not independently audited, and the source repository is public.

- [Authoritative product blueprint](docs/product/Alloca-project-blueprint.md)
- [Protocol, trust model, and implementation decisions](docs/technical/protocol.md)
- [REST, transaction proposals, and MCP reference](docs/technical/backend-api.md)
- [Verification and deployment status](docs/technical/backend-verification.md)
- [Signed chain evidence](docs/technical/chain-evidence.md), separated by network
- [AgentMail reference audit](docs/design/agentmail-reference-audit.md) and [Alloca frontend handoff](docs/design/page-structure.md)
- [Frontend browser QA and motion report](docs/design/frontend-qa.md)
- [Manual browser-wallet QA runbook](docs/technical/manual-browser-wallet-qa.md)
- [Deployment runbook](docs/technical/deployment.md)

## Demo and how-to guide

Open **https://alloca-app.vercel.app/guide** for the plain-language guide to Alloca: the core rule, the four objects, every surface, what works without a wallet, and the full live flow. It includes a detailed app map for Merchant Studio, Customer Storefront, Agent Gateway, Protocol Explorer and the API docs.

Open **https://alloca-app.vercel.app/demo** for the five-step live demo: grant a scoped permit as the customer, let the agent sign one hold in the Agent Workbench, pay as the customer, then verify the public receipt. A full live run takes about five minutes and needs **two distinct Sui Testnet wallets** (customer and agent) with a little Testnet SUI for gas. Both `/demo` and `/guide` include a **Before you start** setup area with the official Sui wallet guide and Testnet faucet links. Steps 01 and 05 are read-only. Visitors with one wallet or less time can use the **60-second proof path** on the demo page, or test grant/revoke signatures with the sample agent button on the Storefront; the contract requires `agent != customer`, so one address cannot complete both sides of a live hold. The same pages are available locally at `/demo` and `/guide`.

The Storefront shows a browser-side **reservation countdown** alongside the recorded deadline (an estimate only; the Sui on-chain clock remains authoritative), refreshes from chain at zero and makes expired-hold cleanup explicit. Before any permit wallet request, the customer reviews the exact customer, agent, drop, price ceiling, expiry, uses and **Payment authority: None**. Merchant Studio includes a nine-step merchant quickstart and opens Drops from `/studio#drops`. Protocol Explorer opens with **Start here** shortcuts to the recorded successful reservation, rejected duplicate, cleanup, purchase, receipt and package publication. The Agent Gateway and `/docs` include a copyable four-tab MCP workflow showing connect → read → prepare → agent-sign → verify, with the signing boundary and error codes explained.

## Run locally

Prerequisites: Node.js 24, npm, and the current [official Sui Testnet CLI](https://docs.sui.io/getting-started/onboarding/sui-install) for Move development. No database, browser wallet, server signing key, or paid service is required to run API unit tests.

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Process check: `http://127.0.0.1:3000/api/health`; chain readiness: `http://127.0.0.1:3000/api/v1/protocol`; MCP: `http://127.0.0.1:3000/api/mcp`. The verified workstation is already configured with the Testnet deployment. On a fresh checkout, set `ALLOCA_PACKAGE_ID` and `ALLOCA_REGISTRY_ID` using the public IDs in [chain evidence](docs/technical/chain-evidence.md#public-sui-testnet--publication-and-signed-lifecycle-confirmed) or your own publication. An unconfigured server returns `BACKEND_NOT_CONFIGURED`, not demo data. If PowerShell blocks `npm.ps1`, use `npm.cmd` in these commands.

Open `http://127.0.0.1:3000/` for the UI. `/store` and `/studio` use the official Sui dApp Kit with installed Wallet Standard wallets, and `/gateway#agent-workbench` uses the same wallet flow to sign a reservation as the authorised agent. Use a Testnet account for write actions. Alloca will prepare a transaction but will never ask for a seed phrase or a key. The [chain evidence](docs/technical/chain-evidence.md) is inspectable without a wallet. External agents connect to `/api/mcp` or `/api/v1` and sign unsigned proposals in their own runtime. The browser Agent Workbench provides the same prepare-and-sign path for the live demo without writing code. The one-wallet real browser permit grant/revoke flow is verified on Testnet; the remaining two-wallet agent hold + customer purchase browser run is documented in the [manual browser-wallet QA runbook](docs/technical/manual-browser-wallet-qa.md).

## Build and test

```powershell
npm test
npm run typecheck
npm run build
sui move -p contracts/alloca build
sui move -p contracts/alloca test
```

## Publish and verify on Sui Testnet

Select **Testnet** in your own Sui CLI wallet. Check its active network and address, and fund that wallet with free **Testnet** SUI using the [official faucet](https://faucet.sui.io/). Never use mainnet or enter a key in the app. The publisher controls the upgrade capability.

```powershell
sui client switch --env testnet
sui client active-env
sui client active-address
sui client publish --path contracts/alloca --dry-run
sui client publish --path contracts/alloca --json
```

Record the created package ID and shared `::protocol::Registry` object ID, not the upgrade capability ID. Record the publication digest. Configure `.env.local` with those IDs and verify readiness. A Vercel backend deployment would use the same variables; the CLI wallet and keys never belong on the host.

With a backend running against your publication, run the separate live test client:

```powershell
$env:ALLOCA_ALLOW_TEST_TRANSACTIONS = "1"
$env:ALLOCA_API_URL = "http://127.0.0.1:3000"
npm run test:live
```

The client creates fresh test wallets in memory, uses the free Sui faucet, and prints public evidence only. It publishes the fictional Yeti Flurry Collection with 12 units and a five-minute hold, and a separate one-unit, 45-second expiry test. It attempts concurrent reservations, an insufficient payment and duplicate cleanup; it checks transaction outcomes before reporting them. Omitting `ALLOCA_API_URL` runs the same REST/MCP handlers in-process against the configured chain. For a new Testnet package the verifier estimates publication gas and may need a second confirmed faucet grant for the same signer. If the faucet declines or the payout outcome is uncertain, it stops without requesting again. The generated test wallets are disposable; use your own signer for a drop you want to manage again later.

For a **disposable** publication, omit `ALLOCA_API_URL`, build the bytecode from this workspace with `sui move -p contracts/alloca build --build-env testnet --dump-bytecode-as-base64 --no-tree-shaking`, save its JSON as UTF-8, and set `ALLOCA_MOVE_ARTIFACT` to the file before running `npm run test:live`. The test client submits only on Testnet or an explicitly configured loopback localnet. The disposable publisher's upgrade key is not retained. Do not use this path for a maintained deployment.

### Reproduce the signed Localnet check

Use a fresh disposable validator with local, unoccupied ports, not an existing validator or user keystore:

```sh
sui start --force-regenesis --committee-size 1 --with-faucet=127.0.0.1:9123 --fullnode-rpc-port 9000
```

Build the bytecode artifact as above, then set `SUI_NETWORK=localnet`, `ALLOCA_MOVE_ARTIFACT` to the checked artifact, and `ALLOCA_ALLOW_TEST_TRANSACTIONS=1`. Leave `ALLOCA_API_URL` unset for publication and the in-process check. For a subsequent check over HTTP, configure a second local API with the printed Localnet package/registry IDs, set `ALLOCA_API_URL` to that API, and unset `ALLOCA_MOVE_ARTIFACT` to reuse the package. The direct reads work without GraphQL; indexed events, rejected-attempt listings and permit discovery need a matching index. A Testnet faucet or a rate-limited public full node can block or slow the public smoke test. Neither a successful Localnet run nor a faucet response is public Testnet confirmation.
