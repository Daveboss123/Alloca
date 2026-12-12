"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReadOf } from "@/lib/site/api";
import { short } from "@/lib/site/api";
import { demo, trace } from "@/lib/site/evidence";
import { interfaces, snippet } from "@/lib/site/snippets";
import { useRead } from "@/lib/site/use-read";
import { RegisterScene } from "./art";
import { Glyph } from "./marks";
import type { GlyphName } from "./marks";
import { Copy, ReadState, Tabs, Tone } from "./ui";

const stages: { name:string; head:string; text:string; icon:GlyphName; cap:string }[] = [
  { name:"Publish the drop", head:"Set the rules before it opens.", text:"The merchant sets price, supply, the hold window and how many times each customer may buy. A shared Move object keeps inventory in sync.", icon:"rules", cap:"MERCHANT / SUPPLY + POLICY" },
  { name:"Grant permission", head:"Give one agent a narrow job.", text:"The customer selects an agent and a drop, then bounds the grant by time, reservation uses and price. It is not a payment approval.", icon:"permit", cap:"CUSTOMER / ONE AGENT + ONE DROP" },
  { name:"Reserve a unit", head:"Set one unit aside, temporarily.", text:"The authorised agent signs with its own wallet. The contract checks the permit, stock and the customer's existing holds before writing a reservation.", icon:"slot", cap:"AGENT / RESERVATION ONLY" },
  { name:"Complete checkout", head:"The customer makes the last move.", text:"Only the customer can sign the purchase. The reserved price, inventory update, merchant proceeds and receipt settle in one transaction.", icon:"receipt", cap:"CUSTOMER / SIGNED PAYMENT" },
];

export function Workflow() {
  const [step, setStep] = useState(0);
  const s = stages[step];
  return <Tabs items={stages.map(({name})=>name)} active={step} change={setStep} label="Allocation stages" vertical className="flow-tabs" render={(name,i)=><><span className="rail-index mono">0{i+1}</span><span>{name}</span><Glyph name="chevron" size={15}/></>}>
    <figure className="flow-stage" key={step}><div className="stage-caption eyebrow"><span>{s.cap}</span><span>FIG. 0{step+1}</span></div><RegisterScene phase={step} icon={s.icon}/><figcaption><h3>{s.head}</h3><p>{s.text}</p></figcaption></figure>
  </Tabs>;
}

const capabilities: {name:string; icon:GlyphName; title:string; text:string; notes:[string,string][]; href:string}[] = [
  { name:"Merchant control", icon:"rules", title:"Make the terms enforceable.", text:"Publish an allocation, define its rules and stop new holds without cancelling valid reservations.", notes:[["Supply","Shared inventory ledger"],["Terms","Price, duration, customer cap"]], href:"/studio" },
  { name:"Scoped permissions", icon:"permit", title:"Permission with a clear edge.", text:"The permit binds one customer, one agent and one drop. A customer can revoke it without handing over wallet keys.", notes:[["Scope","Drop + agent address"],["Limits","Use count, maximum price and expiry"]], href:"/store" },
  { name:"Time-limited holds", icon:"clock", title:"A hold has a deadline.", text:"Move reads the Sui Clock. A hold past its deadline is no longer purchasable; any signer can submit cleanup.", notes:[["Clock","0x6 system object"],["Expiry","Explicit, permissionless cleanup"]], href:"/explorer" },
  { name:"Inventory protection", icon:"slot", title:"One unit can't be held twice.", text:"Shared state coordinates competing reservations. The same customer can't stack active holds on one drop, even through multiple agents.", notes:[["Duplicate","Rejected by Move"],["Oversell","Inventory checked on-chain"]], href:"/explorer" },
  { name:"Customer checkout", icon:"wallet", title:"A reservation doesn't spend.", text:"Checkout uses the recorded hold price and requires the customer to sign. Payment or inventory cannot partially settle.", notes:[["Signer","Customer wallet"],["Payment","Exact reserved price in SUI"]], href:"/store" },
  { name:"On-chain evidence", icon:"receipt", title:"A receipt you can verify.", text:"Read the actual receipt and transaction digest. Both successful actions and committed failures have a traceable outcome.", notes:[["Receipt","Issued only on confirmation"],["Evidence","Direct chain and indexed reads"]], href:trace(demo.purchase) },
];

export function Features() {
  const [step, setStep] = useState(0);
  const f = capabilities[step];
  return <Tabs items={capabilities.map(({name})=>name)} active={step} change={setStep} label="Product features" vertical className="feature-tabs" render={(name,i)=><><Glyph name={capabilities[i].icon} size={20}/><span>{name}</span><span className="mono rail-index">0{i+1}</span></>}>
    <div key={step} className="feature-stage"><div className="feature-text"><span className="eyebrow">CAPABILITY / 0{step+1}</span><h3>{f.title}</h3><p>{f.text}</p><dl>{f.notes.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl><Link className="text-link" href={f.href} prefetch={false}>Explore this capability <Glyph name="arrow" size={15}/></Link></div><RegisterScene phase={step} icon={f.icon} mode="feature"/></div>
  </Tabs>;
}

const stock = [
  { name:"Reserve", title:"One unit is held", text:"A valid agent request moves slot 04 out of availability. It isn't sold.", state:"held", available:11, sold:0, held:1 },
  { name:"Reject duplicate", title:"A second request is rejected", text:"Another attempt for the same customer doesn't create a second hold. Inventory is unchanged.", state:"held", available:11, sold:0, held:1 },
  { name:"Expire", title:"The hold has expired", text:"Checkout is blocked. The held unit isn't available again until a cleanup transaction confirms.", state:"expired", available:11, sold:0, held:1 },
  { name:"Release", title:"Cleanup returns the unit", text:"A signer submits expiry cleanup. The slot is available again, but the permit use stays consumed.", state:"open", available:12, sold:0, held:0 },
  { name:"Purchase", title:"A signed purchase settles", text:"In the checkout branch, the customer pays before expiry. The unit is sold and a receipt is issued.", state:"sold", available:11, sold:1, held:0 },
] as const;

export function InventoryModel() {
  const [step,setStep]=useState(0);
  const s=stock[step];
  return <Tabs items={stock.map(x=>x.name)} active={step} change={setStep} label="Illustrative inventory states" className="inventory-tabs">
    <div className="inventory-stage"><div className="inventory-art"><div className="stage-caption eyebrow"><span>12 UNITS / ILLUSTRATIVE REGISTER</span><span>LOT 01</span></div><div className="slot-grid" aria-label={`12 slots: ${s.available} available, ${s.held} held, ${s.sold} sold`}>{Array.from({length:12},(_,i)=><div key={i} className={`inventory-cell inventory-cell--${i===3?s.state:"open"}`} aria-hidden="true"><span className="mono">{String(i+1).padStart(2,"0")}</span><Glyph name={i===3&&s.state==="sold"?"check":i===3&&s.state==="expired"?"clock":"slot"} size={21}/></div>)}</div></div><div className="inventory-caption" key={step}><span className="eyebrow">SCENARIO 0{step+1}</span><h3>{s.title}</h3><p>{s.text}</p>{step===1 && <Tone state="failed">ACTIVE_RESERVATION_EXISTS</Tone>}<div className="inventory-legend mono"><span>{s.available} available</span><span>{s.held} held</span><span>{s.sold} sold</span></div></div></div>
  </Tabs>;
}

export function Proof() {
  const data = useRead<ReadOf<"drop">>(`drops/${demo.drop}`);
  const testDrop = data.data?.network === "testnet" ? data.data.drop : undefined;
  const measures = [
    { name: "Units in the drop", value: testDrop?.supply, icon: "layer" as const, note: "Initial supply for this collection." },
    { name: "Available units", value: testDrop?.available, icon: "slot" as const, note: "Excludes inventory held or sold." },
    { name: "Units purchased", value: testDrop?.sold, icon: "receipt" as const, note: "Settled on the shared Drop." },
  ];
  return <><div className="proof-source eyebrow"><span className={`status-dot ${testDrop?"":"status-dot--hollow"}`}/><span>{testDrop?"SUI FULL NODE / YETI FLURRY COLLECTION":"YETI FLURRY / TESTNET DATA"}</span><Link className="text-link" href={`/store/${demo.drop}`} prefetch={false}>Inspect drop <Glyph name="north" size={12}/></Link></div>
    <ReadState loading={data.loading} error={data.error} onRetry={data.reload} empty={!data.loading&&!testDrop?"No verified Testnet inventory is available.":undefined}/>
    <div className="proof-metrics">{measures.map(({name,value,icon,note},i)=><article key={name} className={`proof-slab proof-slab--${i}`}><Glyph name={icon} size={21}/><strong>{value ?? "—"}</strong><h3>{name}</h3><p>{note}</p><span className="proof-cut" aria-hidden="true"/></article>)}</div></>;
}

const walk = [
  { title:"Merchant publishes", text:"Publish the fictional Yeti Flurry Collection with 12 units and a five-minute hold window.", icon:"rules" as const, url:trace(demo.published), link:"View the creation transaction" },
  { title:"Customer grants access", text:"One wallet grants one authorised agent to reserve this exact drop. Maximum price, expiry and use count remain explicit.", icon:"permit" as const, url:`/explorer?permit=${demo.permit}`, link:"Inspect the on-chain permit" },
  { title:"Agent discovers with MCP", text:"The gateway exposes real drop and policy reads. It prepares the transaction; the agent signs in its own runtime.", icon:"terminal" as const, url:"/gateway", link:"Open the Agent Gateway" },
  { title:"Agent places a hold", text:"The first reservation is confirmed on-chain. The inventory is held without touching the customer's balance.", icon:"slot" as const, url:trace(demo.reserve), link:"Read the verified reservation" },
  { title:"A repeat is rejected", text:"A competing request for that same customer can't hold another unit. Testnet records the rejected transaction.", icon:"rules" as const, url:trace(demo.duplicate), link:"Inspect the rejected request" },
  { title:"An expired hold is released", text:"The separate one-unit drop uses a 45-second hold. After expiry a cleanup transaction returns the unit without restoring the permit use.", icon:"clock" as const, url:trace(demo.cleanup), link:"Verify the expiry cleanup" },
  { title:"Customer pays and receives proof", text:"The customer signs the exact reserved amount. The protocol updates inventory and issues the receipt together.", icon:"receipt" as const, url:`/explorer?receipt=${demo.receipt}`, link:"Open the purchase receipt" },
] as const;

export function Walkthrough() {
  const [step,setStep]=useState(0);
  const w=walk[step];
  return <Tabs items={walk.map(x=>x.title)} active={step} change={setStep} label="Recorded Testnet walkthrough" vertical className="walk-tabs" render={(name,i)=><><span className="mono rail-index">{String(i+1).padStart(2,"0")}</span><span>{name}</span><Glyph name="chevron" size={14}/></>}>
    <article className="walk-stage" key={step}><div className="stage-caption eyebrow"><span><span className="status-dot"/> RECORDED TESTNET RUN</span><span>YETI / 01</span></div><RegisterScene phase={step} icon={w.icon} mode="evidence"/><div className="walk-stage-copy"><h3>{w.title}</h3><p>{w.text}</p><Link href={w.url} className="text-link" prefetch={false}>{w.link} <Glyph name="north" size={14}/></Link></div></article>
  </Tabs>;
}

export function DeveloperPanel() {
  const [active,setActive]=useState(0);
  const [origin,setOrigin]=useState("");
  useEffect(()=>{setOrigin(window.location.origin);},[]);
  const code=snippet(active,origin);
  return <div className="developer-outer"><div className="developer-window"><div className="window-traffic" aria-hidden="true"><i/><i/><i/><span>ALLOCA / INTEGRATION WORKBENCH</span></div><Tabs items={interfaces} active={active} change={setActive} label="Integration interfaces" className="code-tabs">
    <div className="code-body" key={active}><div className="code-meta"><span className="eyebrow">{active===0?"PREPARE A RESERVATION":active===1?"READ FROM THE LIVE API":"STREAMABLE HTTP"}</span><Copy value={code} name="Copy code" compact/></div><pre tabIndex={0} aria-label={`${interfaces[active]} example`}><code>{code.split("\n").map((line,i)=><span key={i} className={line.startsWith("//") || line.startsWith("#") ? "code-comment" : line.includes("fetch(") || line.startsWith("curl ") ? "code-call" : ""}>{line}{"\n"}</span>)}</code></pre></div>
  </Tabs></div></div>;
}
