import type { Metadata } from "next";
import { Console, Panel } from "@/components/console";
import { McpWorkflowPanel } from "@/components/mcp-workflow";
import { AppLink, Identifier } from "@/components/ui";
import { clay, demo, scanTx, trace } from "@/lib/site/evidence";

export const metadata: Metadata = { title: "Documentation" };
const reads=[
  ["/protocol","Read the package, registry, network and Sui Clock."],["/drops","List active or all drops. Filter by merchant or paginate with before."],
  ["/drops/:dropId","Read the shared drop's availability and terms."],["/drops/:dropId/policy","Read price, expiry and checkout rules."],
  ["/drops/:dropId/reservations","List holds for a drop, optionally by customer."],["/drops/:dropId/reservations/:reservationNumber","Read one reservation."],
  ["/drops/:dropId/customers/:customer","Read the current hold and number of purchases."],["/permits/:permitId","Read a grant's scope, uses and status."],
  ["/permits?customer=…","Discover a wallet's permits and read their current state."],["/receipts/:receiptId","Read a confirmed purchase receipt."],
  ["/receipts?customer=…","List receipts owned by a wallet."],["/events","Read indexed events with optional type and sender filters."],
  ["/rejections","Read committed reservation failures, optionally scoped by Drop."],["/transactions/:digest","Read a committed transaction, its effects and events."],
] as const;
const writes=[
  ["/reservations/eligibility","Check supplied dropId, permitId, customer and agent. Advisory only."],
  ["/reservations/prepare","Return unsigned transaction bytes with the expected signer."],
  ["/reservations/verify","Match a confirmed digest against the exact requested scope."],
  ["/reservations/release-expired","Prepare permissionless cleanup for an elapsed hold."],
  ["/transactions/prepare","Prepare merchant, permit, checkout, or cleanup actions."],
] as const;

export default function Docs() {
  return <Console surface="docs" eyebrow="ALLOCA / DEVELOPER DOCS" title="Build with Alloca." description="A reservation is a scoped, time-limited action. It is not a payment instruction." action={<AppLink href="/gateway">Open Agent Gateway</AppLink>}>
    <div className="docs-grid"><nav aria-label="On this page" className="docs-nav"><p className="eyebrow">ON THIS PAGE</p><a href="#quickstart">Quickstart</a><a href="#routes">API routes</a><a href="#signing">Signing and evidence</a><a href="#project">Project &amp; Testnet</a></nav>
      <div className="docs-content"><section id="quickstart"><Panel title="Quickstart" eyebrow="CONNECT → READ → PREPARE → SIGN → VERIFY"><p className="panel-text">Discover a drop, read its policy, inspect the customer-granted permit, prepare the hold, sign with the authorised agent wallet, then verify the exact reservation evidence. The MCP server never signs for the agent.</p><McpWorkflowPanel/></Panel></section>
      <section id="routes"><Panel title="REST and MCP routes" eyebrow="VERSIONED / PUBLIC CHAIN DATA"><p className="panel-text">REST paths below are relative to <code>/api/v1</code>. JSON responses return <code>ok</code> and either <code>data</code> or a structured <code>error</code>. Amounts and timestamps are decimal strings.</p><div className="docs-endpoints">{[["GET",reads],["POST",writes]].flatMap(([method,entries])=>(entries as typeof reads | typeof writes).map(([path,help])=><div key={`${method}-${path}`}><span className="eyebrow">{String(method)}</span><code>{path}</code><p>{help}</p></div>))}<div><span className="eyebrow">POST</span><code>/api/mcp</code><p>Streamable HTTP with nine protocol tools.</p></div></div></Panel></section>
      <section id="signing"><Panel title="Signing and transaction evidence" eyebrow="NO SERVER SIGNER"><ol className="simple-steps"><li><strong>Prepare.</strong> A <code>signature_required</code> proposal names the expected signer, network, package and unsigned transaction kind. It changes no inventory.</li><li><strong>Sign.</strong> Reconstruct with <code>Transaction.fromKind</code>. Review the transaction and gas with the authorised wallet before submitting. Checkout is customer-only.</li><li><strong>Verify.</strong> Read <code>/transactions/:digest</code>, or call reservation verification with the exact scope. <code>TRANSACTION_NOT_CONFIRMED</code> is not a success or a failure.</li></ol><p className="panel-text">Older transactions are served by Sui&apos;s GraphQL index when the public full node has pruned their checkpoints. The response <code>source</code> says which supplied the evidence. An elapsed hold can no longer be purchased; an explicit cleanup must confirm before inventory is released, and cleanup does not return the permit use. Indexed activity can lag chain reads.</p><AppLink href={trace(demo.purchase)}>Inspect a real purchase</AppLink></Panel></section>
      <section id="project"><Panel title="Testnet verification release" eyebrow="PROJECT INFORMATION"><p className="panel-text">Alloca was built for the <a className="text-link" href={clay} target="_blank" rel="noopener noreferrer">CLAY Hackathon</a>. The fictional test collection demonstrates real Testnet outcomes. This version is not intended for mainnet funds and has not been independently audited.</p><dl className="data-list"><div><dt>Testnet package</dt><dd><Identifier id={demo.packageId} kind="package ID"/></dd></div><div><dt>Publication</dt><dd><Identifier id={demo.publication} href={scanTx(demo.publication)} kind="publication digest"/></dd></div></dl></Panel></section></div>
    </div>
  </Console>;
}
