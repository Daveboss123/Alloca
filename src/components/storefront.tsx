"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { addressLike, duration, readApi, sameAddress, short, sui, timestamp } from "@/lib/site/api";
import type { Drop, ReadOf, Reservation } from "@/lib/site/api";
import { demo } from "@/lib/site/evidence";
import { buildPermitDraft } from "@/lib/site/permit";
import type { PermitDraft } from "@/lib/site/permit";
import { useRead } from "@/lib/site/use-read";
import { DropIllustration } from "./art";
import { Console, DemoHint, Field, MetricStrip, Panel } from "./console";
import { Glyph } from "./marks";
import { ReservationCountdown } from "./reservation-countdown";
import { AppLink, Identifier, ReadState, Tone } from "./ui";
import { useCustomerWallet, useWalletWrite, WalletButton, WalletRoot, WriteFeedback } from "./wallet";

export function Storefront({ id }: { id?: string }) {
  return <WalletRoot>{id ? <DropDetail id={id}/> : <Catalog/>}</WalletRoot>;
}

function DropCard({ drop, network }: { drop: Drop; network: string }) {
  return <article className="drop-card"><Link href={`/store/${drop.id}`} prefetch={false} aria-label={`Inspect ${drop.name}`}><DropIllustration alt={drop.id!==demo.drop}/></Link><div className="drop-card-body"><div className="card-line"><Tone state={drop.state}/><span className="eyebrow">{network==="testnet"?"TESTNET":"LOCALNET"}</span></div><h2><Link href={`/store/${drop.id}`} prefetch={false}>{drop.name}</Link></h2><p>{drop.description || "On-chain limited allocation."}</p><dl><div><dt>Price</dt><dd>{sui(drop.priceMist)} SUI</dd></div><div><dt>Available</dt><dd>{drop.available} / {drop.supply}</dd></div><div><dt>Hold</dt><dd>{duration(drop.holdMs)}</dd></div></dl><AppLink href={`/store/${drop.id}`}>Inspect drop</AppLink></div></article>;
}

function Catalog() {
  const [before,setBefore]=useState<string>();
  const drops=useRead<ReadOf<"listDrops">>(`drops?state=active${before?`&before=${encodeURIComponent(before)}`:""}`);
  return <Console surface="store" eyebrow="02 / CUSTOMER STOREFRONT" title="Browse the drops." description="Read each drop's terms before granting permission. An agent can reserve a unit; only you can sign payment." action={<WalletButton/>}>
    <DemoHint step="DEMO STEP 01" title="Open a live Testnet drop" href="/demo#step-drop" linkLabel="Open demo step">Open the Yeti drop and compare its price, availability and hold window. No wallet is needed for this read-only step.</DemoHint>
    <div className="console-note"><Glyph name="slot" size={20}/><div><strong>Public Testnet catalog</strong><p>Test inventory is illustrative merchandise. Prices and availability are actual on-chain values.</p></div><Link href={`/store/${demo.drop}`} prefetch={false} className="text-link">Verified Yeti drop <Glyph name="north" size={14}/></Link></div>
    <section className="catalog-section" aria-label="Active drops"><header className="line-head"><h2>Active allocations</h2><button type="button" className="button button--quiet" onClick={drops.reload}>Refresh</button></header>
    <ReadState loading={drops.loading} error={drops.error} empty={!drops.loading&&drops.data?.items.length===0?"No active drops on this page.":undefined} onRetry={drops.reload}/>
    <div className="drop-grid">{drops.data?.items.map((drop)=><DropCard key={drop.id} drop={drop} network={drops.data!.network}/>)}</div>
    <div className="pagination">{before&&<button type="button" className="button" onClick={()=>setBefore(undefined)}>Newest drops</button>}{drops.data?.nextCursor&&<button type="button" className="button" onClick={()=>setBefore(drops.data!.nextCursor!)}>Older drops <Glyph name="arrow"/></button>}</div></section>
  </Console>;
}

function DropDetail({ id }: { id: string }) {
  const wallet=useCustomerWallet();
  const valid=addressLike(id);
  const idPath=encodeURIComponent(id);
  const dropState=useRead<ReadOf<"drop">>(valid?`drops/${idPath}`:null);
  const policy=useRead<ReadOf<"policy">>(valid?`drops/${idPath}/policy`:null);
  const walletAddress=wallet.address;
  const hold=useRead<ReadOf<"customer">>(valid&&walletAddress?`drops/${idPath}/customers/${walletAddress}`:null);
  const permits=useRead<ReadOf<"permits">>(valid&&walletAddress?`permits?customer=${walletAddress}`:null);
  const reservations=useRead<ReadOf<"reservations">>(valid&&walletAddress?`drops/${idPath}/reservations?customer=${walletAddress}`:null);
  const receipts=useRead<ReadOf<"receipts">>(valid&&walletAddress?`receipts?customer=${walletAddress}`:null);
  const [createdPermit,setCreatedPermit]=useState<{id:string;digest:string}>();
  const [permitForm,setPermitForm]=useState(false);
  const [permitStage,setPermitStage]=useState<"form"|"review">("form");
  const [permitDraft,setPermitDraft]=useState<PermitDraft>();
  const write=useWalletWrite(({digest,input})=>{dropState.reload();hold.reload();permits.reload();reservations.reload();receipts.reload();if(input.action==="create_permit"){setPermitForm(false);setPermitStage("form");setPermitDraft(undefined);readApi<ReadOf<"transaction">>(`transactions/${digest}`).then(({transaction})=>{const event=transaction.events.find((item)=>item.name==="PermitCreated");if(event?.name==="PermitCreated")setCreatedPermit({id:event.data.permitId,digest});}).catch(()=>{});}});
  const drop=dropState.data?.drop;
  const [formError,setFormError]=useState("");
  const agentInput=useRef<HTMLInputElement>(null);
  const allow=Boolean(wallet.address&&wallet.testnet&&dropState.data?.network==="testnet");
  const active=hold.data?.activeReservation;
  const connectedTone=wallet.address&&!wallet.testnet?"Connect a Testnet account before creating permissions or signing checkout.":null;
  const dropPermits=permits.data?.items.filter((permit)=>sameAddress(permit.dropId,id));
  function signPermit(){if(!drop||!permitDraft)return;setFormError("");void write.submit((signer)=>({action:"create_permit",signer,agent:permitDraft.agent,dropId:drop.id,expiresAtMs:permitDraft.expiresAtMs,maxPriceMist:permitDraft.maxPriceMist,usageLimit:permitDraft.usageLimit}),"Permit creation");}
  function refreshReservation(){hold.reload();reservations.reload();dropState.reload();}
  return <Console surface="store" eyebrow="02 / DROP DETAILS" title={drop?.name ?? "Drop details."} description={drop?.description || "Review the on-chain inventory and checkout terms."} action={<WalletButton/>}>
    <div className="breadcrumb"><Link className="text-link" href="/store" prefetch={false}>Storefront</Link><Glyph name="chevron" size={13}/><span>{drop?.name || "Drop"}</span></div>
    <DemoHint step="DEMO STEPS 02 + 04" title="Grant a permission, then pay as the customer" href="/demo#step-permit" linkLabel="Open demo step">Connect the customer wallet to grant one agent a limited permit. After the agent places a hold in the Agent Workbench, return here to review and pay. One wallet? The sample agent button tests a grant signature, but a live hold needs a separate agent wallet.</DemoHint>
    <ReadState loading={dropState.loading} error={!valid?"Enter a valid Sui Drop ID.":dropState.error} onRetry={valid?dropState.reload:undefined}/>
    {drop&&<>
      <div className="drop-detail-grid"><div className="drop-visual"><DropIllustration alt={drop.id!==demo.drop}/><div className="stage-caption eyebrow"><span>ALLOCATION REGISTER</span><span>{dropState.data?.network} / ILLUSTRATION</span></div></div><Panel title="Reservation terms" eyebrow="DIRECT CHAIN READ" action={<Tone state={drop.state}/>}><MetricStrip entries={[{label:"Available",value:drop.available},{label:"Price",value:sui(drop.priceMist),unit:"SUI"}]}/><dl className="data-list"><div><dt>Hold window</dt><dd>{duration(drop.holdMs)}</dd></div><div><dt>Purchases per wallet</dt><dd>{drop.customerCap}</dd></div><div><dt>Checkout signer</dt><dd>Customer wallet only</dd></div><div><dt>Drop ID</dt><dd><Identifier id={drop.id} href={drop.explorerUrl} kind="drop ID"/></dd></div></dl><ReadState error={policy.error} onRetry={policy.reload}/></Panel></div>
      <WriteFeedback status={write.status}/>{connectedTone&&<div className="console-note"><Glyph name="wallet"/><p>{connectedTone}</p></div>}
      <div className="console-two"><Panel id="permits" title="Agent permissions" eyebrow="ONE AGENT / ONE DROP" action={<div className="panel-head-actions">{allow&&<button type="button" className="button button--blue" onClick={()=>{setPermitForm((s)=>!s);setCreatedPermit(undefined);setPermitStage("form");setPermitDraft(undefined);setFormError("");}} aria-expanded={permitForm}><Glyph name={permitForm?"close":"plus"} size={15}/>{permitForm?"Close form":"Grant permit"}</button>}{walletAddress&&<button type="button" className="button button--quiet" onClick={permits.reload} disabled={permits.loading}>Refresh</button>}</div>}>
      <p className="panel-text">The agent can reserve under these limits. It cannot buy for you.</p>
      {walletAddress&&<p className="panel-text panel-small">After granting a permit, copy its ID for the <Link className="text-link" href="/gateway#agent-workbench" prefetch={false}>Agent Workbench</Link>. A confirmed permit can take a few seconds to appear in the index. Refresh if the list is still empty.</p>}
      {!walletAddress&&<div className="inline-connect"><WalletButton/> <span>Connect a wallet to grant, view or revoke a permit.</span></div>}
      {permitForm&&allow&&permitStage==="form"&&<form className="console-form" onSubmit={(e)=>{e.preventDefault();setFormError("");const fields=new FormData(e.currentTarget);const result=buildPermitDraft({agent:String(fields.get("agent")??""),ceiling:String(fields.get("ceiling")??""),minutes:String(fields.get("minutes")??""),uses:String(fields.get("uses")??"")},Date.now());if(!result.ok){setFormError(result.error);return;}setPermitDraft(result.draft);setPermitStage("review");}}>
        <Field name="Agent wallet address" help="The agent signs its own reservation. For this test, any Sui address works."><input ref={agentInput} name="agent" required placeholder="0x…" autoComplete="off" spellCheck={false} defaultValue={permitDraft?.agent??""}/></Field><button type="button" className="sample-agent" onClick={()=>{if(agentInput.current)agentInput.current.value=demo.agent;}}>Use the sample agent address <Glyph name="arrow" size={13}/></button><div className="form-row"><Field name="Maximum price (SUI)"><input name="ceiling" defaultValue={permitDraft?.ceiling??sui(drop.priceMist)} required inputMode="decimal"/></Field><Field name="Expires in minutes"><input name="minutes" type="number" min={1} max={1440} defaultValue={permitDraft?.minutes??"60"} required/></Field><Field name="Allowed uses"><input name="uses" type="number" min={1} max={9999} defaultValue={permitDraft?.usageLimit??"1"} required/></Field></div>
        {formError&&<p className="form-error" role="alert">{formError}</p>}<button className="button button--blue" disabled={write.busy}>Review permission <Glyph name="arrow"/></button></form>}
      {permitForm&&allow&&permitStage==="review"&&permitDraft&&drop&&<div className="permit-review" role="group" aria-label="Review agent permission">
        <p className="eyebrow">REVIEW PERMISSION · NOT SIGNED YET</p>
        <h3>Check the permission before your wallet opens.</h3>
        <dl className="permit-review-list">
          <div><dt>Customer</dt><dd>{wallet.address?<Identifier id={wallet.address} kind="customer address"/>:"Not connected"}</dd></div>
          <div><dt>Authorised agent</dt><dd><Identifier id={permitDraft.agent} kind="agent address"/></dd></div>
          <div><dt>Drop</dt><dd>{drop.name} <span className="mono permit-review-id">{short(drop.id)}</span></dd></div>
          <div><dt>Maximum price</dt><dd>{sui(permitDraft.maxPriceMist)} SUI</dd></div>
          <div><dt>Expiry</dt><dd>{timestamp(permitDraft.expiresAtMs)} <span className="permit-review-muted">({permitDraft.minutes} min from review)</span></dd></div>
          <div><dt>Allowed uses</dt><dd>{permitDraft.usageLimit}</dd></div>
          <div><dt>Payment authority</dt><dd><strong>None</strong></dd></div>
        </dl>
        <div className="permit-review-statement"><Glyph name="rules" size={20}/><p><strong>This agent can reserve inventory under these limits. It cannot purchase on your behalf or spend your SUI.</strong></p></div>
        <ul className="permit-review-notes"><li>This permission applies only to this drop.</li><li>The customer can revoke it. Revocation blocks future use of the permit but does not automatically invalidate an existing valid hold.</li><li>The agent must use its own wallet to sign a reservation.</li></ul>
        {formError&&<p className="form-error" role="alert">{formError}</p>}
        <div className="permit-review-actions"><button type="button" className="button button--blue" disabled={write.busy} onClick={signPermit}>Review and sign permit <Glyph name="arrow"/></button><button type="button" className="button" disabled={write.busy} onClick={()=>{setPermitStage("form");setFormError("");}}>Back to edit</button></div>
      </div>}
      {createdPermit&&<div className="console-note permit-created" role="status"><Glyph name="permit" size={20}/><div><strong>New permit: <Identifier id={createdPermit.id} kind="permit ID"/></strong><p>Copy this ID and paste it into the Agent Workbench as the agent. Refresh the list if it has not appeared yet.</p></div><Link className="text-link" href="/gateway#agent-workbench" prefetch={false}>Agent Workbench <Glyph name="arrow" size={13}/></Link></div>}
      {walletAddress&&<><ReadState loading={permits.loading} error={permits.error} empty={!permits.loading&&dropPermits?.length===0?"No permits for your wallet on this drop.":undefined} onRetry={permits.reload}/>{dropPermits?.map(permit=><div key={permit.id} className="record-row"><div className="record-main"><Tone state={permit.status}/><Identifier id={permit.id} href={permit.explorerUrl} kind="permit ID"/><p className="mono">Agent {permit.agent.slice(0,10)}… · {permit.remaining} uses left</p><p>Maximum {sui(permit.maxPriceMist)} SUI · {timestamp(permit.expiresAtMs)}</p></div>{allow&&!permit.revoked&&<button className="button" type="button" disabled={write.busy} onClick={()=>void write.submit(signer=>({action:"revoke_permit",permitId:permit.id,signer}),"Permit revocation")}>Revoke</button>}</div>)}</>}
       </Panel><Panel id="your-reservation" title="Your reservation" eyebrow="CUSTOMER-SIGNED CHECKOUT" action={walletAddress&&<button type="button" className="button button--quiet" onClick={()=>{hold.reload();reservations.reload();dropState.reload();}}>Refresh status</button>}>
       {!walletAddress ? <p className="panel-text">Connect your wallet to see any hold made on your behalf. This settlement requires your signature.</p> : <ReadState loading={hold.loading} error={hold.error} empty={!hold.loading&&hold.data&&!active?"There is no active hold for this wallet on this drop.":undefined} onRetry={hold.reload}/>}
       {active&&<><ReservationDetail row={active} clockMs={hold.data?.clockMs} checking={hold.loading} onExpire={refreshReservation}/>{allow&&<div className="panel-actions">{active.state==="active"?<><button type="button" className="button button--blue" disabled={write.busy||hold.loading} onClick={()=>void write.submit((signer)=>({action:"purchase",signer,dropId:drop.id,reservationNumber:active.reservationNumber}),"Purchase")}>Review and pay {sui(active.priceMist)} SUI</button><button type="button" className="button" disabled={write.busy||hold.loading} onClick={()=>void write.submit((signer)=>({action:"release_own",signer,dropId:drop.id,reservationNumber:active.reservationNumber}),"Hold release")}>Release hold</button></>:<button type="button" className="button button--blue" disabled={write.busy||hold.loading} onClick={()=>void write.submit((signer)=>({action:"release_expired",signer,dropId:drop.id,reservationNumber:active.reservationNumber,customer:active.customer}),"Expiry cleanup")}>Clean up expired hold</button>}</div>}</>}
       {walletAddress&&reservations.data?.items.some(r=>r.reservationNumber!==active?.reservationNumber)&&<div className="reservation-history"><h3>Reservation history</h3>{reservations.data.items.filter(r=>r.reservationNumber!==active?.reservationNumber).map(r=><div key={r.reservationNumber} className="record-row"><span className="mono">#{r.reservationNumber}</span><Tone state={r.state}/>{r.receiptId&&<AppLink href={`/explorer?receipt=${r.receiptId}`}>Receipt</AppLink>}</div>)}</div>}
      </Panel></div>
      <Panel id="receipts" title="Purchase receipts" eyebrow="CONFIRMED PURCHASES"><ReadState loading={receipts.loading} error={receipts.error} empty={!walletAddress?"Connect your wallet to list its receipts.":!receipts.loading&&receipts.data?.items.filter(r=>sameAddress(r.dropId,id)).length===0?"No receipts for this drop yet.":undefined} onRetry={receipts.reload}/>{receipts.data?.items.filter(r=>sameAddress(r.dropId,id)).map(receipt=><div key={receipt.id} className="record-row"><Identifier id={receipt.id} href={receipt.explorerUrl} kind="receipt ID"/><span>{sui(receipt.amountMist)} SUI</span><AppLink href={`/explorer?receipt=${receipt.id}`}>Inspect receipt</AppLink></div>)}</Panel>
    </>}
  </Console>;
}

function ReservationDetail({ row, clockMs, checking, onExpire }: { row: Reservation; clockMs?: string; checking: boolean; onExpire: () => void }) {
  const expired = row.state === "expired_pending_cleanup";
  return <div className="reservation-record">
    <div className="reservation-top">
      <Tone state={row.state}/>
      {row.state === "active"
        ? <ReservationCountdown expiresAtMs={row.expiresAtMs} clockMs={clockMs} checking={checking} onExpire={onExpire}/>
        : <span className="reservation-countdown reservation-countdown--expired"><Glyph name="clock" size={14}/>{expired ? "Expired · awaiting cleanup" : row.state}</span>}
    </div>
    <dl className="data-list"><div><dt>Hold</dt><dd className="mono">#{row.reservationNumber}</dd></div><div><dt>Recorded price</dt><dd>{sui(row.priceMist)} SUI</dd></div><div><dt>Deadline</dt><dd>{timestamp(row.expiresAtMs)}</dd></div></dl>
    {row.state === "active"
      ? <p className="reservation-clock-note">Countdown is a browser estimate based on the latest chain clock. The Sui on-chain clock decides whether this hold is still valid.</p>
      : expired && <p className="reservation-clock-note">Expired · awaiting cleanup. This unit still occupies inventory until an explicit cleanup transaction confirms. Cleanup does not restore the permit use.</p>}
  </div>;
}
