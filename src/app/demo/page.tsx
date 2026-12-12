import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { DemoGuide } from "@/components/demo-guide";
import { Glyph } from "@/components/marks";
import { clay, demo, scanTx, trace } from "@/lib/site/evidence";

export const metadata: Metadata = {
  title: "Judge walkthrough",
  description: "A five-step, four-minute walkthrough of the Alloca Testnet demo, with read-only and wallet steps clearly separated.",
};

const repo = "https://github.com/Daveboss123/Alloca";

export default function DemoPage() {
  return <><SiteHeader/><main id="main" className="landing demo-page">
    <section className="demo-hero shell" aria-labelledby="demo-title">
      <div className="demo-hero-copy">
        <p className="eyebrow demo-kicker"><span className="status-dot"/> CLAY / JUDGE WALKTHROUGH</p>
        <h1 id="demo-title">Five steps.<br/>About four minutes.</h1>
        <p className="demo-lede">Start here if this is your first visit. The first four steps need no wallet; the last one is a real Sui Testnet signature you approve yourself.</p>
        <div className="hero-buttons demo-actions"><a className="button button--blue" href="#step-model">Start with step 01 <Glyph name="arrow" size={14}/></a><Link className="button" href={`/store/${demo.drop}`} prefetch={false}>Skip to the live drop</Link></div>
        <p className="demo-footnote">No account, email or seed phrase. No mainnet funds.</p>
      </div>
      <aside className="demo-brief" aria-label="Sixty second path">
        <p className="eyebrow">ONLY HAVE 60 SECONDS?</p>
        <ol>
          <li><span>01</span><Link href={`/store/${demo.drop}`} prefetch={false}>Open the live drop <Glyph name="north" size={12}/></Link></li>
          <li><span>02</span><Link href={`/explorer?receipt=${demo.receipt}`} prefetch={false}>Read a real receipt <Glyph name="north" size={12}/></Link></li>
          <li><span>03</span><Link href="/gateway" prefetch={false}>Verify a hold through the API <Glyph name="north" size={12}/></Link></li>
        </ol>
        <dl><div><dt>Network</dt><dd>Sui Testnet</dd></div><div><dt>Wallet</dt><dd>Step 05 only</dd></div><div><dt>Merchandise</dt><dd>Fictional</dd></div><div><dt>Chain data</dt><dd>Real</dd></div></dl>
      </aside>
    </section>

    <section className="demo-run shell" aria-label="Step by step walkthrough">
      <div className="demo-main"><div className="demo-mobile-note"><p className="eyebrow">BEFORE YOU START</p><p>No account or key is needed. Steps 01–04 are read-only; step 05 needs a Sui Testnet wallet with a little Testnet SUI for gas.</p></div><DemoGuide/></div>
      <aside className="demo-aside">
        <div className="demo-card demo-card--before">
          <p className="eyebrow">BEFORE YOU START</p>
          <h2>What you need</h2>
          <ul><li>A browser. Desktop is the best view.</li><li>For step 05, a Sui wallet set to Testnet.</li><li>A small amount of Testnet SUI for gas. The app never asks for a key.</li></ul>
          <p className="demo-small">Steps 01–04 are read-only and safe to repeat.</p>
        </div>
        <div className="demo-card">
          <p className="eyebrow">WHAT IS REAL</p>
          <h2>Evidence, not mockups</h2>
          <p>The Yeti Flurry merchandise is fictional sample inventory. Its drop, receipts, rejections and cleanup transactions are real Sui Testnet events.</p>
          <div className="demo-links"><a href={scanTx(demo.purchase)} target="_blank" rel="noreferrer">Purchase transaction <Glyph name="north" size={12}/></a><Link href={trace(demo.duplicate)} prefetch={false}>Rejected duplicate <Glyph name="arrow" size={12}/></Link><Link href="/explorer" prefetch={false}>Protocol Explorer <Glyph name="arrow" size={12}/></Link></div>
        </div>
        <div className="demo-card">
          <p className="eyebrow">FOR TECHNICAL JUDGES</p>
          <h2>Go straight to the source</h2>
          <div className="demo-links"><a href={repo} target="_blank" rel="noreferrer">GitHub repository <Glyph name="north" size={12}/></a><a href={`${repo}/blob/main/contracts/alloca/sources/protocol.move`} target="_blank" rel="noreferrer">Move contract <Glyph name="north" size={12}/></a><Link href="/docs" prefetch={false}>REST and MCP docs <Glyph name="arrow" size={12}/></Link><a href={`${repo}/blob/main/docs/technical/chain-evidence.md`} target="_blank" rel="noreferrer">Chain evidence <Glyph name="north" size={12}/></a></div>
        </div>
        <div className="demo-card demo-card--quiet">
          <p className="eyebrow">ONE HONEST NOTE</p>
          <p>Granting a permit and revoking it are real signatures. A checkout signature only appears after an authorised agent has placed a hold; the two-party separation is the product, and the recorded lifecycle proves it end to end.</p>
        </div>
      </aside>
    </section>

    <section className="closing shell" aria-labelledby="demo-closing"><div className="closing-panel"><div className="demo-closing-art" aria-hidden="true"><span>RESERVE</span><span>HOLD</span><span>PAY</span><Glyph name="wallet" size={52}/></div><div className="closing-copy"><p className="eyebrow"><span className="status-dot"/> READY WHEN YOU ARE</p><h2 id="demo-closing">Open the live Testnet drop.</h2><p>Inspect the terms, connect a wallet, or just read the recorded receipt. Every path is labelled.</p><Link href={`/store/${demo.drop}`} className="button button--blue" prefetch={false}>Open the live drop <Glyph name="north" size={13}/></Link><p className="demo-credit eyebrow">Built for the <a href={clay} target="_blank" rel="noreferrer">CLAY Hackathon <Glyph name="north" size={11}/></a>.</p></div></div></section>
  </main><SiteFooter/></>;
}
