import Link from "next/link";
import { AllocationPass, ClosingArt, HeaderRegister } from "@/components/art";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { DeveloperPanel, Features, InventoryModel, Proof, Walkthrough, Workflow } from "@/components/landing-interactions";
import { Glyph, Mark } from "@/components/marks";
import { clay, demo, trace } from "@/lib/site/evidence";

const technology = [
  { title:"Sui", detail:"Testnet", icon:"sui" },
  { title:"Move", detail:"Rules on-chain", icon:"rules" },
  { title:"MCP", detail:"Agent integration", icon:"terminal" },
  { title:"Wallet Standard", detail:"Customer authority", icon:"wallet" },
] as const;

const faq = [
  ["What is Alloca?", "Alloca is a merchant-controlled reservation protocol for limited inventory. It lets an authorised agent reserve a unit for a customer without giving it authority to pay."],
  ["Why does an agent need a permit?", "A customer grants one agent permission for a specific drop. The permit states the price ceiling, how many reservations the agent can make, and when that authority expires."],
  ["Can an agent check out for me?", "No. An agent can read drop rules and sign its own request for a hold. Only the customer whose address is recorded on the reservation can sign checkout."],
  ["What happens when a hold expires?", "Checkout stops at the deadline according to the Sui Clock. A permissionless cleanup transaction releases the unit. Expiry or release does not restore a permit use."],
  ["Do pause or revocation cancel valid holds?", "No. Revoking a permit blocks new holds from that permit. Pausing or closing a drop blocks new reservations. A previously valid hold can still be purchased before its own expiry."],
  ["How does Alloca handle competing reservations?", "Each drop uses shared on-chain inventory. Move rejects overselling and prevents a customer from holding multiple units at once on a drop. A wallet limit is not proof of a unique human."],
  ["What is live in the demo?", "The Testnet deployment supports drop publication, scoped permissions, holds, rejection, cleanup, customer checkout, receipts, and merchant withdrawal. The five-step demo runs a live permit, agent hold and customer payment when you have two Testnet wallets; visitors without two wallets can follow the read-only proof path. The Yeti Flurry Collection is sample merchandise; recorded transactions are real Testnet events. No independent audit is claimed."],
] as const;

function SectionHead({ label, title, text }: { label: string; title: string; text?: string }) {
  return <div className="section-head"><div><p className="eyebrow">{label}</p><h2>{title}</h2></div>{text && <p className="section-desc">{text}</p>}</div>;
}

export default function Home() {
  return <><SiteHeader/><main id="main" className="landing">
    <section className="hero" aria-labelledby="hero-title"><HeaderRegister/><div className="shell hero-inner">
      <div className="hero-text"><div className="hero-title"><p className="eyebrow hero-kicker"><span className="status-dot"/> RESERVATION INFRASTRUCTURE</p><h1 id="hero-title"><span className="hero-line"><span>Let agents reserve.</span></span><span className="hero-line"><span>Keep payment yours.</span></span></h1></div><div className="hero-description"><p>Give agents a way to reserve limited inventory. Keep the rules with merchants and the payment with customers.</p><div className="hero-buttons"><Link href="/demo" className="button button--blue" prefetch={false}>Start the demo <Glyph name="north" size={13}/></Link><Link href={`/store/${demo.drop}`} className="hero-secondary" prefetch={false}>Open the live drop <Glyph name="arrow" size={14}/></Link><Link href="/store" className="hero-secondary" prefetch={false}>Browse the Storefront <Glyph name="arrow" size={14}/></Link></div><p className="hero-demo-note">Two Testnet wallets for the live five-step run.</p></div></div>
      <figure className="hero-figure"><AllocationPass/><figcaption className="mobile-art-caption eyebrow"><span>FIG. 01 / ILLUSTRATIVE PASS</span><span><span className="status-dot"/> SLOT 04 HELD</span></figcaption></figure>
    </div></section>

    <section className="tech-section shell" aria-label="Protocol foundation"><div className="tech-rail"><p className="eyebrow">THE FOUNDATION</p><div className="tech-items">{technology.map(({title,detail,icon})=><div key={title}><Glyph name={icon} size={23}/><span><strong>{title}</strong><small>{detail}</small></span></div>)}</div></div></section>

    <section className="marketing-section shell premise" id="product"><SectionHead label="THE PERMISSION BOUNDARY" title="A hold is not a purchase." text="Merchants can give agents access to inventory without giving them access to a customer's funds."/>
      <div className="premise-diagram"><div className="premise-row premise-row--muted"><span className="eyebrow">BROAD AUTHORITY</span><span className="boundary-node"><Glyph name="terminal" size={18}/> Agent</span><span className="boundary-line" aria-hidden="true"/><span className="boundary-node"><Glyph name="wallet" size={18}/> Spending access</span></div><div className="premise-row premise-row--active"><span className="eyebrow"><Mark/> ALLOCA</span><span className="boundary-node"><Glyph name="terminal" size={18}/> Agent</span><span className="boundary-line" aria-hidden="true"/><span className="boundary-node"><Glyph name="slot" size={18}/> Hold inventory</span><span className="boundary-stop" aria-hidden="true"/><span className="boundary-customer"><Glyph name="wallet" size={18}/> <span>Customer signs<br/><small>No agent payment authority</small></span></span></div></div>
    </section>

    <section className="marketing-section shell" id="how-it-works"><SectionHead label="THE ALLOCATION SEQUENCE" title="One drop. Four clear steps." text="An enforceable path from a merchant's terms to a receipt the customer can inspect."/><Workflow/></section>

    <section className="marketing-section section-band" id="features"><div className="shell"><SectionHead label="THE PRODUCT" title="Control at every handoff." text="Set terms, delegate narrowly, and see exactly what settled on-chain."/><Features/></div></section>

    <section className="marketing-section shell" id="inventory"><SectionHead label="SHARED STATE / SUI MOVE" title="Every unit has a state." text="Explore how the shared ledger changes. This model illustrates protocol rules; the live drop is shown below."/><InventoryModel/></section>

    <section className="marketing-section proof-band" id="proof"><div className="shell"><SectionHead label="READ FROM CHAIN" title="Proof, not promises." text="Current inventory for the verified Yeti Flurry drop. These are drop-level readings, not adoption or sales metrics for Alloca."/><Proof/></div></section>

    <section className="marketing-section shell" id="walkthrough"><SectionHead label="RECORDED TESTNET WALKTHROUGH" title="The Yeti Flurry Collection." text="Follow a fictional drop through real Testnet transactions, from publish to purchase."/><Walkthrough/></section>

    <section className="marketing-section developer-band" id="developers"><div className="shell developer-layout"><div className="developer-copy"><p className="eyebrow">FOR BUILDERS</p><h2>Give your agent a real integration.</h2><p>Discover drops, inspect a permit, prepare a hold, and verify its transaction. REST and MCP share the same on-chain rules.</p><Link href="/gateway" className="button button--paper" prefetch={false}>Open Agent Gateway <Glyph name="north" size={13}/></Link><Link href="/docs" className="text-link" prefetch={false}>Read the docs <Glyph name="arrow" size={14}/></Link></div><DeveloperPanel/></div></section>

    <section className="marketing-section shell" id="security"><SectionHead label="SECURITY AND CONTROL" title="A narrow grant. A hard boundary." text="The on-chain protocol is the source of truth. There is no platform wallet handing out another person's authority."/><div className="security-track"><div className="security-line" aria-hidden="true"/>{[
      { label:"01 / MERCHANT", title:"Inventory rules", text:"Supply, price, purchase caps and hold windows are set by the merchant and enforced by the shared Drop.", icon:"rules" as const },
      { label:"02 / PERMISSION", title:"Scoped authority", text:"A customer permits one agent on one drop, with a price ceiling, use limit, expiry and revocation.", icon:"permit" as const },
      { label:"03 / CHECKOUT", title:"Payment stays yours", text:"Only the customer signs payment. A confirmed receipt and digest show what the protocol actually recorded.", icon:"wallet" as const },
    ].map(({label,title,text,icon})=><article key={label}><div className="security-art" aria-hidden="true"><Glyph name={icon} size={42}/><span/><span/><span/></div><p className="eyebrow">{label}</p><h3>{title}</h3><p>{text}</p></article>)}</div><div className="security-foot"><p>Address-based limits are not unique-human identity. This is a Testnet verification release, not an independent audit.</p><Link href="/explorer" className="text-link" prefetch={false}>Inspect the protocol <Glyph name="arrow" size={14}/></Link></div></section>

    <section className="marketing-section faq-section shell" id="faq"><div><p className="eyebrow">QUESTIONS</p><h2>Good to know.</h2><p>What changes when agents can reserve, but not spend.</p></div><div className="faq-list">{faq.map(([question,answer])=><details key={question} name="alloca-faq"><summary><span>{question}</span><Glyph name="plus" size={16}/></summary><p>{answer}</p></details>)}</div></section>

    <section className="closing shell" aria-labelledby="closing-title"><div className="closing-panel"><ClosingArt/><div className="closing-copy"><p className="eyebrow"><span className="status-dot"/> SUI TESTNET</p><h2 id="closing-title">Keep the last move.</h2><p>See how an agent can reserve inventory while a customer stays in control of the purchase.</p><Link href="/demo" className="button button--blue" prefetch={false}>Open the demo <Glyph name="north" size={13}/></Link></div></div><p className="closing-credit eyebrow">Alloca is a <a href={clay} target="_blank" rel="noopener noreferrer">CLAY Hackathon project <Glyph name="north" size={11}/></a>.</p></section>
  </main><SiteFooter/></>;
}
