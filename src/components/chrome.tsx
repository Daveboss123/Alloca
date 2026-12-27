"use client";

import Link from "next/link";
import { useRef } from "react";
import { Glyph, Mark } from "./marks";
import { clay, demo, scanTx } from "@/lib/site/evidence";

export function Brand({ className = "" }: { className?: string }) {
  return <Link className={`brand ${className}`} href="/" prefetch={false} aria-label="Alloca home"><Mark/>Alloca</Link>;
}

const navigation = [["Product", "/#product"], ["How it works", "/#how-it-works"], ["How to use", "/guide"], ["Storefront", "/store"], ["Studio", "/studio"], ["Gateway", "/gateway"], ["Explorer", "/explorer"], ["Security", "/#security"]] as const;

export function SiteHeader() {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => { if (menu.current) menu.current.open = false; };
  return <>
    <div className="announcement"><Link href="/demo" prefetch={false}><span className="status-dot"/> Sui Testnet live <span aria-hidden="true">·</span> Start the five-step demo <Glyph name="north" size={12}/></Link></div>
    <header className="site-header"><div className="shell site-header-inner">
      <Brand/>
      <nav className="site-nav" aria-label="Main navigation">{navigation.map(([name,url])=><Link key={name} href={url} prefetch={false}>{name}</Link>)}</nav>
      <div className="site-actions"><Link href="/docs" prefetch={false} className="button button--quiet">Docs</Link><Link className="button button--paper" href="/studio" prefetch={false}>Open app <Glyph name="north" size={13}/></Link></div>
      <details ref={menu} className="mobile-site-menu" onKeyDown={(event)=>{if(event.key==="Escape" && menu.current?.open){close();menu.current.querySelector("summary")?.focus();}}}>
        <summary aria-label="Navigation menu"><Glyph name="menu"/><Glyph name="close"/></summary>
        <nav aria-label="Mobile navigation">{navigation.map(([name,url])=><Link onClick={close} key={name} href={url} prefetch={false}>{name}</Link>)}<Link href="/docs" onClick={close}>Docs</Link><Link href="/studio" onClick={close} className="button button--blue">Open app <Glyph name="north"/></Link></nav>
      </details>
    </div></header>
  </>;
}

const footerGroups = [
  { title: "Product", links: [["How it works", "/#how-it-works"], ["How to use Alloca", "/guide"], ["Demo", "/demo"], ["Merchant Studio", "/studio"], ["Storefront", "/store"], ["Security", "/#security"]] },
  { title: "Build", links: [["Agent Gateway", "/gateway"], ["Protocol Explorer", "/explorer"], ["Documentation", "/docs"], ["Sui Testnet", scanTx(demo.publication)]] },
];
export function SiteFooter() {
  return <footer className="site-footer"><div className="shell">
    <div className="foot-grid"><div className="foot-brand"><Brand/><p>Reservation infrastructure for human and agent commerce.</p></div>
    {footerGroups.map(({title,links})=><div className="foot-links" key={title}><h2 className="eyebrow">{title}</h2>{links.map(([name,url])=>url.startsWith("/")?<Link key={name} href={url} prefetch={false}>{name}</Link>:<a key={name} href={url} target="_blank" rel="noopener noreferrer">{name} <Glyph name="north" size={12}/></a>)}</div>)}
    <div className="foot-links"><h2 className="eyebrow">Project</h2><a href={clay} target="_blank" rel="noopener noreferrer">CLAY Hackathon <Glyph name="north" size={12}/></a><Link href="/docs#project" prefetch={false}>Testnet &amp; project notes</Link></div></div>
    <div className="foot-base mono"><span>© {new Date().getUTCFullYear()} Alloca</span><span><span className="status-dot"/> Sui Testnet / Verification release</span></div>
  </div></footer>;
}
