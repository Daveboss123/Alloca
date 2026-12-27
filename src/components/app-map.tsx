import Link from "next/link";
import { Glyph } from "./marks";

const surfaces = [
  {
    id: "studio", index: "01", actor: "MERCHANT", title: "Merchant Studio", href: "/studio", link: "Open Merchant Studio",
    summary: "Publish limited inventory and manage the rules around it.",
    now: "Inspect the Yeti drop's terms, availability, reservations and purchases in a read-only preview, and follow the merchant quickstart.",
    wallet: "Connect as the merchant to create a drop, edit terms, activate, pause or close it, release expired holds and withdraw proceeds. Only the recorded merchant can manage it or withdraw; the payout address is fixed at creation.",
  },
  {
    id: "store", index: "02", actor: "CUSTOMER", title: "Customer Storefront", href: "/store", link: "Open Storefront",
    summary: "Browse drops and authorise one agent without handing over payment authority.",
    now: "Read live terms for active drops before connecting a wallet.",
    wallet: "Grant or revoke a permit for a specific agent, review an active hold, pay the locked price and see receipts.",
  },
  {
    id: "gateway", index: "03", actor: "AGENT", title: "Agent Gateway", href: "/gateway", link: "Open Agent Gateway",
    summary: "A real REST and MCP integration, plus a browser Agent Workbench for signing holds.",
    now: "Run live reads, inspect a permit, check eligibility, prepare an unsigned hold and verify a recorded reservation.",
    wallet: "In the Agent Workbench, connect the authorised agent wallet, paste a permit and sign one reservation. External agents use the MCP endpoint with their own signer.",
  },
  {
    id: "explorer", index: "04", actor: "EVERYONE", title: "Protocol Explorer", href: "/explorer", link: "Open Protocol Explorer",
    summary: "Follow the public evidence on Sui Testnet.",
    now: "Read the package and registry, inspect drops, holds, permits, receipts, events, rejected attempts and transaction digests.",
    wallet: "Not needed. Chain evidence is public; direct chain reads and indexed history are labelled separately.",
  },
  {
    id: "docs", index: "05", actor: "DEVELOPERS", title: "API documentation", href: "/docs", link: "Open API docs",
    summary: "The reference for building an agent integration.",
    now: "Read every REST route and MCP tool, error codes, the signing flow and copyable examples.",
    wallet: "Your agent runtime uses its own Sui signer to review and submit unsigned proposals. Alloca never holds your key.",
  },
] as const;

export function AppMap({ detailed = false }: { detailed?: boolean }) {
  return <div className={`app-map-grid${detailed ? " app-map-grid--detailed" : ""}`}>
    {surfaces.map((surface) => <article className="app-map-card" id={detailed ? surface.id : undefined} key={surface.id}>
      <p className="eyebrow">{surface.index} / {surface.actor}</p>
      <h3>{surface.title}</h3>
      <p className="app-map-summary">{surface.summary}</p>
      {detailed && <dl>
        <div><dt>No wallet</dt><dd>{surface.now}</dd></div>
        <div><dt>With wallet</dt><dd>{surface.wallet}</dd></div>
      </dl>}
      <Link href={surface.href} prefetch={false} className="text-link app-map-link">{surface.link} <Glyph name="arrow" size={14}/></Link>
    </article>)}
  </div>;
}
