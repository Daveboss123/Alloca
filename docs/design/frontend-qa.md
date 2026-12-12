# Alloca frontend verification

The production build runs at `http://127.0.0.1:3000/` on this workstation and at **https://alloca-app.vercel.app**, reads the verified public Sui Testnet package, and serves REST and MCP on the same origin. The hosted project uses Vercel deployment protection turned off so a judge or visitor can open it without an account.

## Reference and implementation

- Compared the live AgentMail home page at 1440 px from top to footer and the hero/nav at 1920 and 390 px, supplemented by HEX and the free Arche reference. Preserved the split-copy hero, generous dark editorial rails, contrasting late close, tall proof slabs, and framed integrations. [Reference evidence](agentmail-reference-audit.md) distinguishes full checks from spot checks.
- Alloca's registered-cell mark, cobalt pass, inventory field, receipt and technical diagrams are original. No AgentMail logo, text, proprietary typeface or artwork is bundled. The desktop art is authored SVG with an original pre-baked 17 KB grain tile. The mobile hero is a roughly 48 KB WebP rendered from Alloca's own pass and cropped responsively. All allowed motion is finite and optional.
- Official SIL OFL Latin subsets of **Funnel Sans** and **JetBrains Mono** are self-hosted. Funnel Sans is the fallback actually declared by the reference for its licensed Aeonik Soft Pro, not a claim to reproduce that proprietary face.
- Reused Frontend Atlas's hero choreography, SVG path draw, state-stage and reduced-motion guidance. Added Tailwind CSS/PostCSS and the official Sui dApp Kit Core/React. No smooth-scroll, WebGL, general-purpose component kit, or animation library is needed. Playwright Core was installed in the QA temporary directory, not added to the app runtime.

## Production checks

| Check | Actual result |
|---|---|
| Build and TypeScript | `npm run build` passed, including the production TypeScript check. |
| Backend tests | **14 passed**. Added a test for same-port Next.js loopback alias handling, with mismatched port/scheme and non-loopback origins rejected. The previous **33 Move tests** passed; the Move package was not changed by this UI work. |
| Landing page | Playwright against installed Chrome exercised workflow keyboard navigation, feature switching, hold expiry and release, recorded rejection link, MCP tab, FAQ, and real Testnet proof. Checked the page for overflow at 320/390/768/1024/1440/1920 px. |
| Merchant Studio and Storefront | Verified the mobile menu, selected Drop and reservation data; loaded the actual catalog, a real drop's terms, and opened and dismissed the wallet picker. |
| Gateway and Explorer | Verified a real discovery request and exact historical reservation via browser POST, a live receipt, committed rejection and Drop-scoped indexed rejection. |
| Docs | Loaded the API documentation and checked the corrected 390 px layout. A narrow grid issue that could widen the entire page was fixed without hiding its code content. |
| 404 and metadata | Unknown routes return HTTP 404 with the Alloca 404 page, a page-specific title, `noindex`, and no overflow at 1440 or 390 px. Open Graph, theme colour and sitemap/robots routes are present; sitemap and robots return 200. |
| Live MCP | A real MCP SDK client connected to `http://127.0.0.1:3000/api/mcp` and the hosted `/api/mcp`, listed **9 tools**, and called `list_drops` successfully against Testnet data. |
| Public deployment | **https://alloca-app.vercel.app** built from the public GitHub repository on Vercel, Node 24, with the same Testnet package and registry. `/api/health`, `/api/v1/protocol`, `/store`, `/sitemap.xml` and the public origin all returned 200. The full browser suite above was re-run against the hosted URL and passed with zero console errors, including a real Gateway POST from the deployed origin. |
| Real proposal execution | A throwaway Testnet keypair was funded through the faucet, then created and revoked a permit through the same `/transactions/prepare` proposals the UI uses. Both transactions confirmed on chain (`CuLnvzm1S9KuHKKifL1E6dCBqLU5WEaVMEeCpZiY6f8n`, `9oUuRCgbNioa3LTxfza7Bb7hQSVEhRTobWmLNnnRY5wx`) and gas came from the faucet's address balance. This validates the proposal, signing and gas path; the interactive wallet-extension prompt remains unverified. |
| Browser console | Zero errors in the final functional smoke run. |
| Guided walkthrough | `/demo` was checked at 1440 and 390 px: five steps, persisted completion state, reset, no-JS-visible content, no overflow, and a wallet-only step clearly separated. Contextual step hints were verified on Storefront, Studio, Gateway and Explorer. |
| Package advisory check | No production dependency advisories reported by npm at the time of the check. Not an independent security audit. |
| Unverified | No personal wallet extension was authorised for this browser run, so it did not sign a transaction in the UI. The separate [signed Testnet lifecycle](../technical/chain-evidence.md) verifies actual contract execution, purchase, rejection and receipt evidence. No physical-device run, custom domain, or independent security audit. |

The read-only browser smoke is reproducible via `node scripts/verify-frontend.cjs` with `playwright-core` available through `NODE_PATH`, `AUDIT_BROWSER` pointing to Chrome, and `ALLOCA_PREVIEW_URL` targeting the running Testnet-backed app. `ALLOCA_UI_ARTIFACTS` enables screenshots. A POST used for historical verification reads evidence, not a transaction submission.

## Frontend Atlas audit

Ran the installed `motion-audit.mjs` for 15 scroll steps at **390, 768, 1440 and 1920 px**, in normal and reduced-motion mode, against the hosted `alloca-app` build. Across all eight runs: **0 px horizontal overflow**, **0 console errors**, **0 stuck invisible elements**; observed CLS was at most **0.011** at 390 px and p95 frame intervals stayed **16.8-16.9 ms**. One **116 ms** long animation frame remained at 1440 px in normal mode; there were no long frames in the other seven runs. These are headless lab observations with screenshot capture, not field-performance guarantees.

The Frontend Atlas pass used a CSS-native stack rather than adding GSAP or Lenis. The signature is the homepage arrival: a line-mask headline reveal, coordinated copy fade and the existing allocation-pass seat. Supporting motion is one reveal system for section headings (`animation-timeline: view()`), a scroll-linked draw on the permission-boundary line, a slow drift on the decorative register, and 2 px hover feedback on proof and security slabs. All of it is transform/opacity only and sits behind `prefers-reduced-motion: no-preference`; content is fully visible without support. The mobile hero keeps its pre-rendered WebP and pre-baked grain.

Machine-local artefacts: `%LOCALAPPDATA%/Temp/opencode/alloca-ui-qa/app-domain-screens/` and `%LOCALAPPDATA%/Temp/opencode/alloca-ui-qa/atlas-app-domain/report.json`. Only original site captures, not reference imagery, belong to the product verification.
