import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./chrome";
import { Glyph } from "./marks";
import type { GlyphName } from "./marks";

export type Surface = "studio" | "store" | "gateway" | "explorer" | "docs";
const surfaces: { id: Surface; label: string; icon: GlyphName }[] = [
  { id:"studio", label:"Merchant Studio", icon:"rules" }, { id:"store", label:"Storefront", icon:"slot" },
  { id:"gateway", label:"Agent Gateway", icon:"terminal" }, { id:"explorer", label:"Protocol Explorer", icon:"search" }, { id:"docs", label:"Docs", icon:"receipt" },
];

export function Console({ surface, eyebrow, title, description, action, children }: { surface: Surface; eyebrow: string; title: string; description: string; action?: ReactNode; children: ReactNode }) {
  return <div className="console">
    <header className="console-header"><div className="console-header-inner"><Brand/><nav aria-label="Alloca applications">{surfaces.map(({id,label,icon})=><Link href={`/${id}`} key={id} prefetch={false} aria-current={surface===id?"page":undefined}><Glyph name={icon} size={15}/>{label}</Link>)}</nav><span className="console-network eyebrow"><span className="status-dot"/> SUI TESTNET</span></div></header>
    <main id="main" className="console-main"><div className="console-intro"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action && <div className="console-intro-action">{action}</div>}</div>{children}</main>
    <footer className="console-footer"><Link href="/" prefetch={false}>Alloca home</Link><span>On-chain reservation infrastructure</span><Link href="/docs#project" prefetch={false}>Testnet release notes <Glyph name="north" size={12}/></Link></footer>
  </div>;
}

export function Panel({ title, eyebrow, action, children, className = "" }: { title: string; eyebrow?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`console-panel ${className}`}><div className="panel-head"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2></div>{action}</div>{children}</section>;
}

export function MetricStrip({ entries }: { entries: {label:string; value:string; unit?:string}[] }) {
  return <dl className="metric-strip">{entries.map(({label,value,unit})=><div key={label}><dt>{label}</dt><dd>{value} {unit&&<small>{unit}</small>}</dd></div>)}</dl>;
}

export function Field({ name, children, help }: { name:string; children:ReactNode; help?:string }) { return <label className="field"><span>{name}</span>{children}{help&&<small>{help}</small>}</label>; }
