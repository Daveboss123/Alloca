# Alloca backend verification

## Workspace audit

- Initial workspace: only the product blueprint, no Git repository, package manifest, application code, Move package, or installed project dependencies. The blueprint is now [Alloca-project-blueprint.md](../product/Alloca-project-blueprint.md); its product rules remain in force.
- Development environment: Windows, Node.js 24.20.0, npm 11.19.0. The official Sui Testnet CLI `1.86.0-dea419e6261a` was installed in Ubuntu WSL after its MystenLabs image layer passed the published SHA-256 check; CLI at `/root/.local/bin/sui` in that distribution. Use Windows `wsl.exe -d Ubuntu-24.04 --exec /root/.local/bin/sui --version` to verify the install.
- The installed `frontend-atlas` skill and free Arche record were reused for the [reference audit](../design/agentmail-reference-audit.md) and frontend planning. No global frontend skill, animation library, paid subscription, or MCP server configuration was installed or changed. The four product interfaces and the public deployment were completed in the frontend phase.
- The [official CLAY submission checklist](https://hackathon.lofitheyeti.com/) was reachable. It asks for a public repository, project identity/logo, and demo video. An on-chain package ID can be supplied. A deployment was created for this pass; the source repository is now public, satisfying the public-repository item.
- Official references checked for implementation: [Sui CLI and Move](https://docs.sui.io/references/cli/move), [Sui SDK and gRPC](https://sdk.mystenlabs.com/sui/clients/grpc), [Sui events](https://docs.sui.io/develop/accessing-data/using-events), [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers), and [MCP’s TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk).

## Backend release gate

A successful backend release requires all of the following:

1. A clean dependency install, passing TypeScript tests/typecheck, and a production API build that can start and accept an MCP client.
2. The pinned Sui toolchain builds the Move package and runs the Move tests.
3. A Testnet package and Registry are published, configured, and independently read back.
4. The live verification run records successful and rejected reservations, unchanged inventory on a rejected purchase, expiry and cleanup, customer-signed purchase/receipt, and merchant withdrawal. No sample or local evidence substitutes for a Testnet digest.

## Recorded results

| Check | Result |
|---|---|
| Clean install from `package-lock.json` | Passed (`npm ci --offline --ignore-scripts` after populating the npm cache) |
| `npm test` | **18 passed, 0 failed** on 27 December 2026. Includes the MCP SDK client with workflow-snippet consistency, the indexed Drop-filter regression, same-port browser origin normalisation, the pruned-transaction GraphQL index fallback, countdown formatting/boundaries and permit-review validation. The previous 15-test run passed before this polish pass. |
| `npm run typecheck` and `npm run build` | Both passed in the project workspace with Next.js 16.4.6 |
| Running production backend on loopback | **Passed** at `http://127.0.0.1:3000` with the Testnet IDs in `.env.local` and no keys. The actual `/api/v1/protocol` response confirmed readiness and two public Testnet drops. During setup, an unconfigured process returned 503 and invalid input returned 400 as expected. |
| Public Sui Testnet read-back via HTTP and MCP | **Passed.** REST verified the registry, terms, inventory, permitted scope, purchased hold and receipt, rejected payment, and expired cleanup. A real Streamable HTTP client listed all nine tools and verified the winning reservation by its digest and exact scope. |
| Testnet indexed activity | **Passed after correction.** The original signed run's last index check exited on an unsupported combined GraphQL `function`/`affectedObject` filter. The corrected one-filter query scopes by the actual Move call bytes. The running HTTP API then verified the indexed purchase, both per-drop rejection codes, and permit discovery. No re-signing or republication was needed. |
| `npm audit --package-lock-only --omit=dev` | No known vulnerabilities reported by npm for the production lockfile at the time checked. This is not an independent review of the protocol or app. |
| Move build and tests | **33 passed, 0 failed** with Sui CLI 1.86.0 and pinned Testnet framework `2177079a531428cdd05fc726d1fe539ea82ca34c`. The first run stopped in the common fixture: it took a shared object twice within one simulated transaction. The fixture now discovers the ID without taking it and advances between shared reads. `sui move build` compiled `alloca`, and the validated bytecode artifact contains one module and two dependencies. |
| Signed Localnet lifecycle | **Passed** through the running REST and MCP server at `http://127.0.0.1:3001`. It exercised a real local publication, successful and rejected reservations, failed-payment rollback, customer checkout, receipt, payout withdrawal, expiry and duplicate-cleanup rejection. [Localnet evidence](chain-evidence.md) is not public Testnet proof. |
| Testnet publication and signed live verification | **Passed.** The signed lifecycle verified concurrent reservation and last-unit protection, underpayment rollback, customer-only purchase and receipt, merchant withdrawal, and permissionless expiry cleanup including a rejected repeat. [Publication and transaction evidence](chain-evidence.md#public-sui-testnet--publication-and-signed-lifecycle-confirmed) is separate from Localnet. |
| Public app hosting | **Deployed** at https://alloca-app.vercel.app on Vercel, Node 24, from the public `Daveboss123/Alloca` repository. The 27 December 2026 polish commit `62d3f0a` was verified READY on Vercel with all public routes and the hosted MCP client. It reads the same Testnet package and registry; deployment protection is off for public judging. |

For reproducibility, the Node dependencies pin `@mysten/sui` 3.1.2, `@modelcontextprotocol/sdk` 1.32.2, Next.js 16.4.6, React 19.3.1, Zod 4.6.7 and TypeScript 5.9.3. Next.js 16.4.6 was verified from the available cache after the initial 16.5.1 download stalled; the App Router architecture is unchanged.

**Backend handoff:** The backend gate is met and the [frontend routes](../design/page-structure.md) use it locally and on the [public deployment](deployment.md). The Testnet publication is a disposable verification release, not an audited or maintained production deployment. Use fresh customer, agent, and merchant signers for new journeys. The web application and API run on Vercel; the Move package is deployed publicly on Sui Testnet.

See [README](../../README.md) for the commands to reproduce verification and publish. See [protocol](protocol.md) for the decision record, source-of-truth rules, and trust boundary. The protocol has not been independently audited.
