import type { Metadata } from "next";
import Link from "next/link";
import { AppMap } from "@/components/app-map";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { DemoGuide } from "@/components/demo-guide";
import { Glyph } from "@/components/marks";
import { clay, demo, trace } from "@/lib/site/evidence";

export const metadata: Metadata = {
  title: "Judge demo",
  description: "A five-step live Sui Testnet demo: grant an agent a limited permit, let it reserve one unit, then pay as the customer. Read-only proof links for judges without two wallets.",
};

const repo = "https://github.com/Daveboss123/Alloca";

export default function DemoPage() {
  return <><SiteHeader/><main id="main" className="landing demo-page">
    <section className="demo-hero shell" aria-labelledby="demo-title">
      <div className="demo-hero-copy">
        <p className="eyebrow demo-kicker"><span className="status-dot"/> CLAY / JUDGE DEMO · SUI TESTNET</p>
        <h1 id="demo-title">Five steps.<br/>One real purchase.</h1>
        <p className="demo-lede">You will act as a customer and as an agent. Grant a narrow permission, let the agent hold one unit, then pay as the customer. The Yeti merchandise is fictional; every permit, hold and receipt is real Sui Testnet state.</p>
        <div className="hero-buttons demo-actions"><a className="button button--blue" href="#step-drop">Start with step 01 <Glyph name="arrow" size={14}/></a><Link className="button" href="/guide" prefetch={false}>How to use Alloca</Link></div>
        <p className="demo-footnote">No account or seed phrase. Testnet SUI only. The live run needs two distinct Sui Testnet wallets.</p>
      </div>
      <aside className="demo-brief" aria-label="Read-only proof path">
        <p className="eyebrow">NO SECOND WALLET? 60-SECOND PROOF PATH</p>
        <ol>
          <li><span>01</span><Link href={`/store/${demo.drop}`} prefetch={false}>Open the live drop <Glyph name="north" size={12}/></Link></li>
          <li><span>02</span><Link href={`/explorer?receipt=${demo.receipt}`} prefetch={false}>Read a recorded receipt <Glyph name="north" size={12}/></Link></li>
          <li><span>03</span><Link href={trace(demo.duplicate)} prefetch={false}>Inspect a rejected hold <Glyph name="north" size={12}/></Link></li>
        </ol>
        <dl><div><dt>Network</dt><dd>Sui Testnet</dd></div><div><dt>Wallets</dt><dd>2 for the live run</dd></div><div><dt>Merchandise</dt><dd>Fictional</dd></div><div><dt>Chain data</dt><dd>Real</dd></div></dl>
      </aside>
    </section>

    <section className="demo-run shell" aria-label="Step by step demo">
      <div className="demo-main"><div className="demo-mobile-note"><p className="eyebrow">BEFORE YOU START</p><p>Steps 02–04 need two distinct Sui Testnet wallets: one customer, one agent. Steps 01 and 05 are read-only. Testnet SUI only; no seed phrase is ever requested.</p></div><DemoGuide/></div>
      <aside className="demo-aside">
        <div className="demo-card demo-card--before">
          <p className="eyebrow">BEFORE YOU START</p>
          <h2>What you need</h2>
          <ul><li>A browser. Desktop is the best view.</li><li>Two distinct Sui Testnet wallet addresses with a little Testnet SUI. Two browser profiles or two wallet extensions is easiest.</li><li>Alloca never asks for a private key or seed phrase.</li></ul>
          <p className="demo-small">No second wallet? Use the <a className="text-link" href={`/explorer?receipt=${demo.receipt}`}>recorded receipt</a> and <a className="text-link" href={trace(demo.duplicate)}>rejection</a>, or test a single-wallet permit signature with the sample agent button in step 02.</p>
        </div>
        <div className="demo-card">
          <p className="eyebrow">WHAT IS REAL</p>
          <h2>Testnet state, not a mock</h2>
          <p>The Yeti Flurry Collection is fictional sample inventory. Its drop, permits, reservations, purchases and rejected attempts are real Sui Testnet transactions. A live run adds your own transactions to that same drop.</p>
          <p className="demo-small">Move requires agent and customer to be different addresses. That rule is why the live run needs two wallets. The protocol is on Testnet only and has not been independently audited.</p>
        </div>
        <div className="demo-card">
          <p className="eyebrow">THE REST OF THE APP</p>
          <h2>Where each part fits</h2>
          <div className="demo-links"><Link href="/guide" prefetch={false}>How to use Alloca <Glyph name="arrow" size={12}/></Link><Link href="/studio" prefetch={false}>Merchant Studio <Glyph name="arrow" size={12}/></Link><Link href="/gateway" prefetch={false}>Agent Gateway <Glyph name="arrow" size={12}/></Link><Link href="/explorer" prefetch={false}>Protocol Explorer <Glyph name="arrow" size={12}/></Link><Link href="/docs" prefetch={false}>REST and MCP docs <Glyph name="arrow" size={12}/></Link></div>
          <p className="demo-small">Technical judges: <a className="text-link" href={repo} target="_blank" rel="noreferrer">GitHub repo</a>, <a className="text-link" href={`${repo}/blob/main/contracts/alloca/sources/protocol.move`} target="_blank" rel="noreferrer">Move contract</a>, <a className="text-link" href={`${repo}/blob/main/docs/technical/chain-evidence.md`} target="_blank" rel="noreferrer">chain evidence</a>.</p>
        </div>
      </aside>
    </section>

    <section className="demo-appmap shell" aria-labelledby="appmap-title">
      <div className="section-head"><div><p className="eyebrow">THE WHOLE APP</p><h2 id="appmap-title">Five places, one flow.</h2></div><p className="section-desc">The demo uses the Storefront, Agent Gateway and Protocol Explorer. The <Link className="text-link" href="/guide" prefetch={false}>full guide</Link> explains every surface, both wallet paths and how to create your own drop.</p></div>
      <AppMap/>
    </section>

    <section className="closing shell" aria-labelledby="demo-closing"><div className="closing-panel"><div className="demo-closing-art" aria-hidden="true"><span>RESERVE</span><span>HOLD</span><span>PAY</span><Glyph name="wallet" size={52}/></div><div className="closing-copy"><p className="eyebrow"><span className="status-dot"/> READY WHEN YOU ARE</p><h2 id="demo-closing">Open the live Testnet drop.</h2><p>Inspect the terms, grant a permit with your customer wallet, or leave the wallet path and read the recorded evidence instead.</p><Link href={`/store/${demo.drop}`} className="button button--blue" prefetch={false}>Open the live drop <Glyph name="north" size={13}/></Link><p className="demo-credit eyebrow">Built for the <a href={clay} target="_blank" rel="noreferrer">CLAY Hackathon <Glyph name="north" size={11}/></a>.</p></div></div></section>
  </main><SiteFooter/></>;
}
