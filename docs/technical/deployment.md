# Deploying Alloca

The application is a standard Next.js 16 app. It has no database and needs no server signer, so it can run on Vercel's free plan or any Node.js 24 host.

## Current deployment

| Item | Value |
|---|---|
| Live site | https://alloca-app.vercel.app |
| Legacy alias | https://alloca-dave-a75b.vercel.app (still resolves, not canonical) |
| Vercel project | `alloca` on team `team_nYeRt65eUjsMoUxjjSsq4roh` (project `prj_7vgLSmXql5yN4US7z2wAIj8MjsFq`) |
| Source | `Daveboss123/Alloca` — now **public** |
| Runtime | Next.js on Node.js 24, production branch `main` |
| Protection | Vercel Authentication and password protection disabled for public access |
| Data | Live Sui Testnet package and registry from [chain evidence](chain-evidence.md) |

Verified on 27 December 2026: the public origin returned 200 for `/`, `/guide`, `/demo`, `/studio`, `/store`, `/gateway`, `/explorer`, `/docs`, `/api/health`, `/api/v1/protocol`, `/sitemap.xml` and `/robots.txt` on deployment commit `62d3f0a` (READY on Vercel). The full browser suite passed against the hosted URL with zero console errors, including the new wallet setup links, Studio quickstart, MCP workflow tabs, Explorer Start here shortcuts, Guide and Demo updates. A real MCP SDK client connected to the hosted `/api/mcp`, listed nine tools and read two live Testnet drops. The previous deployment's checks on 26 December 2026 remain in the git history and [frontend QA](../design/frontend-qa.md).

The interactive browser-wallet journey with two real wallet extensions is partially complete: the one-wallet permit grant/revoke flow is confirmed with a real browser extension on Sui Testnet (permit `0x0bac349a86fdbfaa993c7970be76a3dfe38a9b68918d0e8460d5f5f3ab9dc322`; create digest `56PoYS4DMutiHNB6gqo28Jj7t9fwLpUUpJyQu3tS8Nsw`; revoke digest `7mTqLtb3jyDhhA5i3aFumM6xJXgxfURxLc9pjLGrELYD`). The remaining two-wallet agent hold + customer purchase path is documented in [manual browser-wallet QA](manual-browser-wallet-qa.md).


## Required environment variables

| Variable | Value |
|---|---|
| `SUI_NETWORK` | `testnet` |
| `ALLOCA_PACKAGE_ID` | The public package ID in [chain evidence](chain-evidence.md) |
| `ALLOCA_REGISTRY_ID` | The public registry ID in [chain evidence](chain-evidence.md) |
| `ALLOCA_SITE_URL` | The final public origin, for example `https://alloca.example` |
| `ALLOCA_ALLOWED_ORIGINS` | The same public origin, comma-separated if there is more than one |

`ALLOCA_SITE_URL` sets canonical metadata, Open Graph URLs, `sitemap.xml` and `robots.txt`. When it is unset, the app falls back to Vercel's deployment URL and then to `http://127.0.0.1:3000`.

`ALLOCA_ALLOWED_ORIGINS` gates browser writes. Same-port loopback requests are accepted automatically. Vercel's own deployment URL is trusted through `VERCEL_URL`, but a production alias or custom domain must be listed explicitly or storefront POSTs such as wallet preparation will return `ORIGIN_FORBIDDEN`.

Optional: `ALLOCA_REQUESTS_PER_MINUTE` (default `90`) caps requests per process. `ALLOCA_CLIENT_IP_HEADER` is only safe when a controlled ingress overwrites that header; do not set it to a client-controlled header.

## GitHub and Vercel

1. Create a repository and push this workspace. `.env.local`, `.next`, build output and `node_modules` are already ignored.
2. Import the repository into Vercel as a Next.js project. Use Node.js 24.
3. Add the environment variables above to Production and Preview.
4. Deploy. Then open `/api/v1/protocol` on the deployment and confirm `ok: true`, `network: "testnet"` and the expected package ID.
5. Open `/store`, prepare a wallet action and confirm the API accepts the origin. Read-only pages must work without a wallet.

If the first deployment uses a generated URL, set `ALLOCA_SITE_URL` and `ALLOCA_ALLOWED_ORIGINS` to that URL and redeploy, or attach the final domain first and use it in both variables.

## Any other Node host

```powershell
npm ci
npm run build
npm run start
```

`npm run start` binds to `127.0.0.1` for safety on a workstation. On a host, run `next start --hostname 0.0.0.0 --port <port>` behind TLS. Only the web process needs to be exposed; there is no separate API service.

## Post-deployment checks

- `/api/health` returns the Alloca service identity and MCP path.
- `/api/v1/protocol` reads the live Testnet package and registry.
- `/api/mcp` initialises with an MCP client and lists nine tools.
- `/store` lists the Testnet drop and `/explorer` opens the recorded receipt and rejection.
- A browser write is prepared, signed in the user's wallet and then verified through `/api/v1/transactions/:digest`.
- `sitemap.xml` and `robots.txt` use the public origin.

## Limits of this release

- The protocol is a disposable Testnet verification release, not an audited mainnet deployment.
- The per-process rate guard is best-effort on serverless hosts that run several instances. Add a shared limiter before exposing paid or high-traffic writes.
- The one-wallet UI wallet flow (permit grant and revoke) has been completed with a real browser wallet extension on Testnet; the full two-wallet agent hold + customer purchase browser journey is still pending. Follow [manual browser-wallet QA](manual-browser-wallet-qa.md) for the two-wallet run before claiming it passed.
