import type { Metadata } from "next";
import Link from "next/link";
import { AppMap } from "@/components/app-map";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { Glyph } from "@/components/marks";
import { MerchantQuickstart } from "@/components/merchant-quickstart";
import { WalletSetup } from "@/components/wallet-setup";
import { demo, trace } from "@/lib/site/evidence";

export const metadata: Metadata = {
  title: "How to use Alloca",
  description: "A plain-language guide to Alloca: what it does, the four objects, every app surface and how to run a live Testnet hold and purchase with two wallets.",
};

const objects = [
  { name: "Drop", text: "A merchant's allocation: name, price, supply, hold window, purchase cap and payout address. Published and managed in Merchant Studio." },
  { name: "Permit", text: "A customer's narrow permission for one agent on one drop. It sets a maximum price, an expiry and a number of uses, and the customer can revoke it at any time." },
  { name: "Hold", text: "One unit set aside by the authorised agent. Inventory leaves available; no SUI moves. A hold expires at its deadline and needs an explicit cleanup transaction to return stock." },
  { name: "Receipt", text: "Issued to the customer when payment confirms. It links the customer, drop, hold number and purchase transaction." },
] as const;

const flow = [
  {
    role: "MERCHANT", surface: "Merchant Studio",
    title: "Publish a drop with rules.",
    text: "Connect the merchant wallet, set the price, supply, hold window, purchase cap and payout address, sign, then activate the drop.",
    href: "/studio", link: "Open Merchant Studio",
  },
  {
    role: "CUSTOMER", surface: "Customer Storefront",
    title: "Grant one agent a permit.",
    text: "Open the drop, connect the customer wallet and authorise a specific agent address with a price ceiling, expiry and usage count. This is permission to reserve — never permission to spend.",
    href: `/store/${demo.drop}#permits`, link: "Grant a permit on the live drop",
  },
  {
    role: "AGENT", surface: "Agent Gateway → Agent Workbench",
    title: "Sign one reservation.",
    text: "Connect the agent wallet, paste the permit ID, check eligibility and sign the prepared hold. External agents do the same through MCP or REST with their own signer.",
    href: "/gateway#agent-workbench", link: "Open Agent Workbench",
  },
  {
    role: "CUSTOMER", surface: "Customer Storefront",
    title: "Pay the locked price.",
    text: "Switch back to the customer wallet. The active hold appears under Your reservation; only the customer can sign the exact recorded price before the deadline.",
    href: `/store/${demo.drop}#your-reservation`, link: "Open your reservation",
  },
  {
    role: "EVERYONE", surface: "Protocol Explorer",
    title: "Verify the receipt and evidence.",
    text: "Read the customer-owned receipt, the purchase digest and the on-chain events. The same explorer shows committed rejected reservation attempts.",
    href: "/explorer", link: "Open Protocol Explorer",
  },
] as const;

export default function GuidePage() {
  return <><SiteHeader/><main id="main" className="landing guide-page">
    <section className="guide-hero shell" aria-labelledby="guide-title">
      <div>
        <p className="eyebrow demo-kicker"><span className="status-dot"/> HOW TO USE ALLOCA</p>
        <h1 id="guide-title">A hold is not a purchase.<br/>Here is how to use it.</h1>
        <p className="demo-lede guide-lede">Alloca lets an AI agent reserve limited inventory under rules a customer sets, while the customer keeps control of payment. This guide explains the whole app: what each part does, what you can do with or without a wallet, and how to run the full flow live on Sui Testnet.</p>
        <div className="hero-buttons demo-actions"><Link className="button button--blue" href="/demo" prefetch={false}>Run the five-step live demo <Glyph name="north" size={13}/></Link><Link className="button" href={`/store/${demo.drop}`} prefetch={false}>Open the live drop</Link></div>
        <p className="demo-footnote">Testnet only. Yeti Flurry merchandise is fictional; permits, holds, purchases and receipts are real Sui Testnet state.</p>
      </div>
      <aside className="guide-rule-card" aria-label="The core rule">
        <p className="eyebrow">THE CORE RULE</p>
        <p className="guide-rule">An agent can put your name on a unit for a few minutes. It cannot pay the bill.</p>
        <dl>
          <div><dt>Agent</dt><dd>Inspects terms and places a hold</dd></div>
          <div><dt>Customer</dt><dd>Grants a permit and signs payment</dd></div>
          <div><dt>Merchant</dt><dd>Sets the rules, inventory and payout</dd></div>
        </dl>
      </aside>
    </section>

    <section className="guide-section guide-band" aria-label="Before you start">
      <div className="shell"><WalletSetup/></div>
    </section>

    <section className="guide-section shell" id="what">
      <div className="section-head"><div><p className="eyebrow">WHAT ALLOCA IS</p><h2>Permission to reserve, not permission to spend.</h2></div><p className="section-desc">Alloca is reservation infrastructure, not a shop and not an AI agent. It is the rulebook and shared ledger that merchants, customers and agents use together.</p></div>
      <div className="guide-two">
        <div className="guide-prose">
          <p>Imagine a limited product drop. A customer wants an AI agent to secure a unit the moment it becomes available, but does not want to give that agent a wallet or a card.</p>
          <p>With Alloca, the customer signs a <strong>permit</strong>: one agent, one drop, a maximum price, an expiry and a limited number of uses. The agent uses that permit to place a <strong>hold</strong> on one unit. Inventory is set aside, but no money moves.</p>
          <p>Only the customer&apos;s wallet can turn that hold into a <strong>purchase</strong>, at the exact price recorded when the hold was created. The merchant receives proceeds and the customer receives a receipt that anyone can verify.</p>
          <p>The rules are enforced by a Sui Move contract, not by this website. The site only reads chain state and prepares unsigned transactions for your own wallet to approve.</p>
        </div>
        <div className="guide-objects">
          {objects.map((item, index) => <article key={item.name}><span className="mono">0{index + 1}</span><div><h3>{item.name}</h3><p>{item.text}</p></div></article>)}
        </div>
      </div>
    </section>

    <section className="guide-section guide-band" id="flow">
      <div className="shell">
        <div className="section-head"><div><p className="eyebrow">THE FULL LIVE FLOW</p><h2>From a merchant&apos;s rules to a customer&apos;s receipt.</h2></div><p className="section-desc">These are the five moments of one real Testnet purchase. The <Link className="text-link" href="/demo" prefetch={false}>demo</Link> walks through steps 02–05 with live links.</p></div>
        <ol className="guide-flow">
          {flow.map((step, index) => <li key={step.title}>
            <span className="guide-flow-num mono" aria-hidden="true">0{index + 1}</span>
            <div className="guide-flow-body">
              <p className="eyebrow">{step.role} / {step.surface}</p>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              <Link href={step.href} prefetch={false} className="text-link">{step.link} <Glyph name="arrow" size={14}/></Link>
            </div>
          </li>)}
        </ol>
        <div className="guide-callout"><Glyph name="wallet" size={22}/><p><strong>What a live run needs:</strong> two distinct Sui Testnet wallet addresses — one customer, one agent — each with a little Testnet SUI for gas. Two browser profiles or two wallet extensions is the easiest setup. Move requires <span className="mono">agent ≠ customer</span>, so one address cannot complete both sides.</p></div>
      </div>
    </section>

    <section className="guide-section shell" aria-label="Merchant quickstart">
      <MerchantQuickstart/>
    </section>

    <section className="guide-section shell" id="surfaces">
      <div className="section-head"><div><p className="eyebrow">THE APP, AREA BY AREA</p><h2>What each surface does — and how to use it.</h2></div><p className="section-desc">Everything here talks to the same Sui Testnet deployment. Read-only actions work without a wallet; signing actions always ask your own wallet.</p></div>
      <AppMap detailed/>
    </section>

    <section className="guide-section guide-band" id="paths">
      <div className="shell">
        <div className="section-head"><div><p className="eyebrow">CHOOSE YOUR PATH</p><h2>What needs a wallet — and how many.</h2></div><p className="section-desc">You do not need two wallets to understand Alloca. Pick the path that matches your time and setup.</p></div>
        <div className="guide-needs">
          <article>
            <p className="eyebrow">NO WALLET · READ ONLY</p>
            <h3>Inspect the whole product</h3>
            <p>Browse the live drop in the Storefront, read its terms in Merchant Studio, run real reads and verify a recorded reservation in Agent Gateway, and inspect receipts, events and rejected attempts in Protocol Explorer.</p>
            <div className="guide-need-links"><Link href={`/explorer?receipt=${demo.receipt}`} prefetch={false} className="text-link">Read a recorded receipt <Glyph name="arrow" size={13}/></Link><Link href={trace(demo.duplicate)} prefetch={false} className="text-link">Inspect a rejected hold <Glyph name="arrow" size={13}/></Link></div>
          </article>
          <article>
            <p className="eyebrow">ONE WALLET · REAL SIGNATURES</p>
            <h3>Grant a permit or create a drop</h3>
            <p>Connect a single Sui Testnet wallet to grant and revoke a permit in the Storefront, or create and manage your own drop in Merchant Studio. Use the sample agent address to test the permit signature alone; it cannot place a hold on your behalf.</p>
            <div className="guide-need-links"><Link href={`/store/${demo.drop}#permits`} prefetch={false} className="text-link">Grant a permit <Glyph name="arrow" size={13}/></Link><Link href="/studio" prefetch={false} className="text-link">Open Merchant Studio <Glyph name="arrow" size={13}/></Link></div>
          </article>
          <article>
            <p className="eyebrow">TWO WALLETS · LIVE PURCHASE</p>
            <h3>Reserve as agent, pay as customer</h3>
            <p>The customer grants a permit to the agent address. The agent signs a hold in the Agent Workbench. The customer returns to the drop, sees the active hold and signs the payment. Every step is a real Testnet transaction.</p>
            <div className="guide-need-links"><Link href="/demo#step-permit" prefetch={false} className="text-link">Open the five-step demo <Glyph name="arrow" size={13}/></Link><Link href="/gateway#agent-workbench" prefetch={false} className="text-link">Open Agent Workbench <Glyph name="arrow" size={13}/></Link></div>
          </article>
        </div>
      </div>
    </section>

    <section className="guide-section shell" id="honest">
      <div className="section-head"><div><p className="eyebrow">WHAT IS REAL</p><h2>Testnet state, labelled honestly.</h2></div><p className="section-desc">Alloca is a hackathon verification release. Here is exactly what is real, what is sample, and which rules surprise people.</p></div>
      <div className="guide-honest">
        <div><p className="eyebrow">REAL</p><p>The Sui Testnet Move package, registry, drop terms and inventory, permits, holds, purchases, receipts, withdrawals, rejected reservation transactions and cleanup transactions.</p></div>
        <div><p className="eyebrow">FICTIONAL</p><p>The Yeti Flurry Collection merchandise and description. It is sample inventory used to demonstrate the protocol with real transactions.</p></div>
        <div><p className="eyebrow">NOT INCLUDED</p><p>Mainnet funds, real money or shipping, an independent security audit, or proof that a wallet belongs to a unique human. Testnet SUI has no real value.</p></div>
      </div>
      <ul className="guide-rules">
        <li><strong>Two distinct signers.</strong> Move rejects a permit where the agent and customer are the same address.</li>
        <li><strong>Revoking or pausing does not cancel a valid hold.</strong> It blocks new holds; the customer can still pay that existing hold before its deadline.</li>
        <li><strong>Expiry does not return stock by itself.</strong> Anyone can submit the cleanup transaction after the deadline. Cleanup does not restore the consumed permit use.</li>
        <li><strong>Payment is exact and customer-only.</strong> The customer pays the price recorded with the hold. The agent never has authority to spend.</li>
      </ul>
    </section>

    <section className="closing shell" aria-labelledby="guide-closing"><div className="closing-panel"><div className="demo-closing-art" aria-hidden="true"><span>RESERVE</span><span>HOLD</span><span>PAY</span><Glyph name="wallet" size={52}/></div><div className="closing-copy"><p className="eyebrow"><span className="status-dot"/> READY TO TRY IT</p><h2 id="guide-closing">Run the five-step demo.</h2><p>Act as customer and agent with two Testnet wallets, or take the no-wallet proof path and inspect the recorded lifecycle.</p><Link href="/demo" className="button button--blue" prefetch={false}>Open the demo <Glyph name="north" size={13}/></Link></div></div></section>
  </main><SiteFooter/></>;
}
