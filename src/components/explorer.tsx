"use client";

import Link from "next/link";
import { useState } from "react";
import { addressLike, digestLike, short, sui, timestamp } from "@/lib/site/api";
import type { ReadOf, TxEvidence } from "@/lib/site/api";
import { demo, trace } from "@/lib/site/evidence";
import { useRead } from "@/lib/site/use-read";
import { Console, DemoHint, Field, MetricStrip, Panel } from "./console";
import { Glyph } from "./marks";
import { AppLink, Identifier, ReadState, Tabs, Tone } from "./ui";

const views=["Registry","Drops","Reservations","Permits","Purchases","Events","Rejections","Transactions"] as const;
const eventLabel=(value:string)=>value.replace(/([a-z])([A-Z])/g,"$1 $2");

const verifiedExamples = [
  { label: "Successful reservation", tag: "Confirmed transaction", detail: "ReservationCreated · hold #1", href: trace(demo.reserve), id: demo.reserve },
  { label: "Rejected duplicate reservation", tag: "Committed on-chain rejection", detail: "ACTIVE_RESERVATION_EXISTS", href: trace(demo.duplicate), id: demo.duplicate },
  { label: "Expired reservation cleanup", tag: "Permissionless cleanup", detail: "One-unit expiry drop", href: trace(demo.cleanup), id: demo.cleanup },
  { label: "Successful purchase", tag: "Confirmed transaction", detail: "PurchaseCompleted", href: trace(demo.purchase), id: demo.purchase },
  { label: "Customer receipt", tag: "Receipt", detail: "Linked to the purchase digest", href: `/explorer?receipt=${demo.receipt}`, id: demo.receipt },
  { label: "Testnet package publication", tag: "Package publication", detail: "Alloca Move package", href: trace(demo.publication), id: demo.publication },
] as const;

function VerifiedExamples() {
  return <section className="explorer-start" aria-labelledby="explorer-start-title">
    <div className="explorer-start-head"><div><p className="eyebrow">VERIFIED TESTNET EXAMPLES</p><h2 id="explorer-start-title">Start here.</h2></div><p>Open any recorded Sui Testnet record below. Successful transactions, a committed rejection, cleanup, a receipt and package publication can all be inspected without connecting a wallet.</p></div>
    <div className="explorer-start-grid">{verifiedExamples.map((item) => <Link key={item.label} href={item.href} prefetch={false} className="explorer-start-link" aria-label={`${item.label} — ${item.tag}`}><span className="eyebrow">{item.tag}</span><strong>{item.label}</strong><span className="explorer-start-meta"><span>{item.detail}</span><span className="mono">{short(item.id)}</span></span><Glyph name="arrow" size={14}/></Link>)}</div>
  </section>;
}

export function Explorer({ query }: { query: { transaction?:string; receipt?:string; permit?:string; drop?:string; view?:string } }) {
  const [view,setView]=useState(query.transaction?7:query.receipt?4:query.permit?3:query.view==="rejections"?6:query.drop?2:0);
  const [dropId,setDrop]=useState(addressLike(query.drop??"")?query.drop!:demo.drop);
  const [receipt,setReceipt]=useState(addressLike(query.receipt??"")?query.receipt!:demo.receipt);
  const [digest,setDigest]=useState(digestLike(query.transaction??"")?query.transaction!:demo.purchase);
  const inspect=(id:string)=>{setDigest(id);setView(7);};
  return <Console surface="explorer" eyebrow="04 / PROTOCOL EXPLORER" title="Follow the evidence." description="Read Alloca’s public chain state, confirmed transactions and indexed activity. Sources are labelled separately." action={<AppLink href="/docs">Read the API docs</AppLink>}>
    <DemoHint step="DEMO STEP 05" title="Compare a purchase with a rejection" href="/demo#step-evidence" linkLabel="Open demo step">Open the recorded receipt, then the duplicate rejection. Both are committed Sui Testnet transactions, not sample rows. Wallet cancellations and pre-checks are never listed here.</DemoHint>
    <VerifiedExamples/>
    <Tabs items={views} active={view} change={setView} label="Protocol evidence categories" className="explorer-tabs">
      {view===0&&<Registry/>}{view===1&&<Drops select={(id)=>{setDrop(id);setView(2);}}/>}
      {view===2&&<Reservations id={dropId} change={setDrop} select={(id)=>{setReceipt(id);setView(4);}}/>}{view===3&&<PermitLookup initial={query.permit}/>}
      {view===4&&<PurchaseLookup id={receipt} change={setReceipt} inspect={inspect}/>}{view===5&&<Indexed kind="events" inspect={inspect}/>}
      {view===6&&<Indexed kind="rejections" initialDrop={query.drop} inspect={inspect}/>}{view===7&&<TransactionLookup id={digest} change={setDigest}/>}
    </Tabs>
  </Console>;
}

function Query({ label, initial, submit, check, reset }: { label:string; initial:string; submit:(value:string)=>void; check:(value:string)=>boolean; reset?:()=>void }) {
  const [error,setError]=useState("");
  return <form className="query-form" onSubmit={(event)=>{event.preventDefault();const text=String(new FormData(event.currentTarget).get("q")??"").trim();if(!check(text)){setError(`Enter a valid ${label.toLowerCase()}.`);return;}setError("");submit(text);}}><div><Field name={label}><input name="q" defaultValue={initial} required spellCheck={false} autoComplete="off" className="mono"/></Field>{error&&<p className="form-error" role="alert">{error}</p>}</div><button className="button button--blue"><Glyph name="search" size={14}/> Inspect</button>{reset&&<button type="button" className="button" onClick={()=>{setError("");reset();}}>Clear filter</button>}</form>;
}

function Pages({ cursor, next, select }: { cursor?: string; next?: string | null; select:(v?:string)=>void }) {
  return <div className="pagination">{cursor&&<button type="button" className="button" onClick={()=>select(undefined)}>Newest</button>}{next&&<button type="button" className="button" onClick={()=>select(next)}>Older entries <Glyph name="arrow" size={13}/></button>}</div>;
}

function Registry() {
  const state=useRead<ReadOf<"protocol">>("protocol"), p=state.data;
  return <Panel title="Package and registry" eyebrow="DIRECT FROM SUI" action={<button type="button" className="button button--quiet" onClick={state.reload}>Refresh</button>}><ReadState loading={state.loading} error={state.error} onRetry={state.reload}/>{p&&<><MetricStrip entries={[{label:"Network",value:p.network},{label:"Registered drops",value:p.dropCount}]}/><dl className="data-list"><div><dt>Package</dt><dd><Identifier id={p.packageId} href={p.packageUrl} kind="package ID"/></dd></div><div><dt>Registry</dt><dd><Identifier id={p.registryId} href={p.registryUrl} kind="registry ID"/></dd></div><div><dt>Sui Clock</dt><dd>{timestamp(p.clockMs)}</dd></div></dl></>}<div className="panel-actions"><AppLink href={trace(demo.publication)}>Verify the recorded Testnet publication</AppLink></div></Panel>;
}

function Drops({ select }: { select:(id:string)=>void }) {
  const [page,setPage]=useState<string>();
  const data=useRead<ReadOf<"listDrops">>(`drops?state=all${page?`&before=${page}`:""}`);
  return <Panel title="Published drops" eyebrow="SHARED REGISTRY"><ReadState loading={data.loading} error={data.error} empty={!data.loading&&data.data?.items.length===0?"There are no registered drops on this page.":undefined} onRetry={data.reload}/>{data.data?.items.map(row=><div className="record-row" key={row.id}><div className="record-main"><strong>{row.name}</strong><p>{row.available} available · {row.held} held · {row.sold} sold</p><Identifier id={row.id} href={row.explorerUrl} kind="Drop ID"/></div><Tone state={row.state}/><button type="button" className="button" onClick={()=>select(row.id)}>View reservations</button><AppLink href={`/store/${row.id}`}>Storefront</AppLink></div>)}<Pages cursor={page} next={data.data?.nextCursor} select={setPage}/></Panel>;
}

function Reservations({ id, change, select }: { id:string; change:(id:string)=>void; select:(receipt:string)=>void }) {
  const [page,setPage]=useState<string>();
  const data=useRead<ReadOf<"reservations">>(`drops/${id}/reservations${page?`?before=${page}`:""}`);
  return <Panel title="Reservations for a drop" eyebrow="DIRECT SHARED OBJECT DATA"><Query label="Drop ID" initial={id} check={addressLike} submit={(value)=>{change(value);setPage(undefined);}}/><ReadState loading={data.loading} error={data.error} empty={!data.loading&&data.data?.items.length===0?"No reservations for this drop on this page.":undefined} onRetry={data.reload}/>{data.data?.items.map(row=><div key={row.reservationNumber} className="record-row"><div className="record-main"><strong>Hold #{row.reservationNumber}</strong><p>Deadline {timestamp(row.expiresAtMs)} · {sui(row.priceMist)} SUI</p><Identifier id={row.permitId} kind="permit ID"/></div><Tone state={row.state}/>{row.receiptId&&<button type="button" className="button" onClick={()=>select(row.receiptId!)}>Inspect receipt</button>}</div>)}<Pages cursor={page} next={data.data?.nextCursor} select={setPage}/></Panel>;
}

function PermitLookup({ initial }: { initial?:string }) {
  const [id,setId]=useState(addressLike(initial??"")?initial!:demo.permit);
  const data=useRead<ReadOf<"permit">>(`permits/${id}`), p=data.data?.permit;
  return <Panel title="Inspect an agent permit" eyebrow="PUBLIC PERMISSION SCOPE"><Query label="Permit ID" initial={id} check={addressLike} submit={setId}/><ReadState loading={data.loading} error={data.error} onRetry={data.reload}/>{p&&<><div className="card-line"><Identifier id={p.id} href={p.explorerUrl} kind="permit ID"/><Tone state={p.status}/></div><dl className="data-list"><div><dt>Drop</dt><dd><AppLink href={`/store/${p.dropId}`}>{short(p.dropId)}</AppLink></dd></div><div><dt>Customer</dt><dd><Identifier id={p.customer} kind="customer address"/></dd></div><div><dt>Authorised agent</dt><dd><Identifier id={p.agent} kind="agent address"/></dd></div><div><dt>Maximum price</dt><dd>{sui(p.maxPriceMist)} SUI</dd></div><div><dt>Remaining uses</dt><dd>{p.remaining} / {p.usageLimit}</dd></div><div><dt>Expiry</dt><dd>{timestamp(p.expiresAtMs)}</dd></div></dl></>}</Panel>;
}

function PurchaseLookup({ id, change, inspect }: { id:string; change:(id:string)=>void; inspect:(id:string)=>void }) {
  const data=useRead<ReadOf<"receipt">>(`receipts/${id}`), row=data.data?.receipt;
  const events=useRead<ReadOf<"events">>("events?type=PurchaseCompleted");
  return <><Panel title="Purchase receipt" eyebrow="DIRECT ON-CHAIN RECORD"><Query key={id} label="Receipt ID" initial={id} check={addressLike} submit={change}/><ReadState loading={data.loading} error={data.error} onRetry={data.reload}/>{row&&<><div className="card-line"><Identifier id={row.id} href={row.explorerUrl} kind="receipt ID"/><Tone state="confirmed">On-chain receipt</Tone></div><dl className="data-list"><div><dt>Amount</dt><dd>{sui(row.amountMist)} SUI</dd></div><div><dt>Customer</dt><dd><Identifier id={row.customer} kind="customer address"/></dd></div><div><dt>Drop / hold</dt><dd><AppLink href={`/store/${row.dropId}`}>{short(row.dropId)} / #{row.reservationNumber}</AppLink></dd></div><div><dt>Purchased</dt><dd>{timestamp(row.purchasedAtMs)}</dd></div></dl>{row.purchaseDigest&&<div className="panel-actions"><button className="button" type="button" onClick={()=>inspect(row.purchaseDigest!)}>View purchase transaction <Glyph name="arrow"/></button></div>}</>}</Panel><Panel title="Recent purchase events" eyebrow="SUI GRAPHQL INDEX"><ReadState loading={events.loading} error={events.error} empty={!events.loading&&events.data?.items.length===0?"No indexed purchases yet.":undefined} onRetry={events.reload}/>{events.data?.items.map(ev=>ev.name==="PurchaseCompleted"&&<div key={`${ev.digest}-${ev.eventIndex}`} className="record-row"><strong>{sui(ev.data.amountMist)} SUI</strong><button type="button" className="button" onClick={()=>change(ev.data.receiptId)}>Inspect receipt</button><button type="button" className="button" onClick={()=>inspect(ev.digest)}>Transaction</button></div>)}</Panel></>;
}

function Indexed({ kind, inspect, initialDrop }: { kind:"events"|"rejections"; inspect:(id:string)=>void; initialDrop?:string }) {
  const [cursor,setCursor]=useState<string>();
  const [scope,setScope]=useState(addressLike(initialDrop??"")?initialDrop:undefined);
  const suffix=new URLSearchParams();if(cursor)suffix.set("cursor",cursor);if(kind==="rejections"&&scope)suffix.set("dropId",scope);
  const rows=useRead<ReadOf<"events">|ReadOf<"rejections">>(`${kind}${suffix.size?`?${suffix}`:""}`);
  return <Panel title={kind==="events"?"Protocol events":"Rejected reservation attempts"} eyebrow="SUI GRAPHQL INDEX">
    {kind==="rejections"&&<><p className="panel-text">These attempts reached the chain. A wallet rejection or an eligibility failure does not appear here.</p><Query key={scope??"all"} label="Drop ID" initial={scope??""} check={addressLike} submit={(value)=>{setScope(value);setCursor(undefined);}} reset={()=>{setScope(undefined);setCursor(undefined);}}/></>}
    <ReadState loading={rows.loading} error={rows.error} empty={!rows.loading&&rows.data?.items.length===0?"No matching entries on this page.":undefined} onRetry={rows.reload}/>
    {rows.data?.items.map(row=><div key={`${row.digest}-${"eventIndex" in row?row.eventIndex:"failed"}`} className="record-row"><div className="record-main"><strong>{"name" in row?eventLabel(row.name):row.error?.code??"Rejected"}</strong><p>{row.timestamp??"Timestamp not supplied"}</p></div>{"error" in row&&<Tone state="failed"/>}<button type="button" className="button" onClick={()=>inspect(row.digest)}>Inspect transaction <Glyph name="arrow" size={14}/></button></div>)}
    {rows.data&&<p className="panel-text mono">Index checkpoint {rows.data.indexCheckpoint} · {rows.data.indexTimestamp}</p>}<Pages cursor={cursor} next={rows.data?.nextCursor} select={setCursor}/>
  </Panel>;
}

function TransactionLookup({ id, change }: { id:string; change:(digest:string)=>void }) {
  const data=useRead<ReadOf<"transaction">>(`transactions/${id}`);
  return <Panel title="Transaction evidence" eyebrow="DIRECT FULL NODE READ"><Query key={id} label="Transaction digest" initial={id} check={digestLike} submit={change}/><ReadState loading={data.loading} error={data.error} onRetry={data.reload}/>{data.data?.transaction&&<TransactionView tx={data.data.transaction}/>}</Panel>;
}

function TransactionView({ tx }: { tx:TxEvidence }) {
  return <><dl className="data-list"><div><dt>Status</dt><dd><Tone state={tx.status}/></dd></div><div><dt>Digest</dt><dd><Identifier id={tx.digest} href={tx.explorerUrl} kind="transaction digest"/></dd></div><div><dt>Sender</dt><dd>{tx.sender?<Identifier id={tx.sender} kind="sender address"/>:"Not supplied"}</dd></div><div><dt>Checkpoint</dt><dd>{tx.checkpoint??"Not yet available"}</dd></div>{tx.source&&<div><dt>Evidence source</dt><dd>{tx.source==="sui_graphql_index"?"Sui GraphQL index":"Sui full node"}</dd></div>}</dl>{tx.source==="sui_graphql_index"&&<p className="panel-text">This older transaction is read from Sui&apos;s GraphQL index because the public full node no longer serves its checkpoint. It is still committed chain data; events below are decoded from the indexed event bytes.</p>}{tx.error&&<p className="form-error transaction-error"><strong>{tx.error.code}</strong> — {tx.error.message}</p>}<div className="transaction-events"><h3>On-chain events</h3>{tx.events.length?tx.events.map(ev=><details key={`${ev.digest}-${ev.eventIndex}`}><summary>{eventLabel(ev.name)}</summary><pre tabIndex={0} aria-label={`${ev.name} data`}>{JSON.stringify(ev.data,null,2)}</pre></details>):<p className="panel-text">No Alloca protocol events were emitted by this transaction.</p>}</div></>;
}
