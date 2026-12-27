"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { addressLike, duration, mist, sameAddress, sui, timestamp } from "@/lib/site/api";
import type { Drop, ProposalInput, ReadOf } from "@/lib/site/api";
import { demo, trace } from "@/lib/site/evidence";
import { useRead } from "@/lib/site/use-read";
import { DropIllustration } from "./art";
import { Console, DemoHint, Field, MetricStrip, Panel } from "./console";
import { Glyph } from "./marks";
import type { GlyphName } from "./marks";
import { MerchantQuickstart } from "./merchant-quickstart";
import { AppLink, Identifier, ReadState, Tabs, Tone } from "./ui";
import { useCustomerWallet, useWalletWrite, WalletButton, WalletRoot, WriteFeedback } from "./wallet";

const views = ["Overview", "Drops", "Inventory", "Reservations", "Purchases", "Activity", "Settings"] as const;
const icons: GlyphName[] = ["layer", "slot", "rules", "clock", "receipt", "terminal", "wallet"];
export function Studio() { return <WalletRoot><StudioBody/></WalletRoot>; }

function StudioBody() {
  const wallet=useCustomerWallet();
  const [view,setView]=useState(0);
  const [select,setSelect]=useState<string>();
  const [page,setPage]=useState<string>();
  const [resPage,setResPage]=useState<string>();
  const [activityCursor,setActivityCursor]=useState<string>();
  const [form,setForm]=useState<"create"|"edit"|null>(null);
  const catalog=useRead<ReadOf<"listDrops">>(`drops?state=all${wallet.address?`&merchant=${wallet.address}`:""}${page?`&before=${page}`:""}`);
  const chosen=select ?? (wallet.address?catalog.data?.items[0]?.id:demo.drop);
  const read=useRead<ReadOf<"drop">>(chosen?`drops/${chosen}`:null);
  const ledger=useRead<ReadOf<"reservations">>(chosen&&[3,4].includes(view)?`drops/${chosen}/reservations${resPage?`?before=${resPage}`:""}`:null);
  const events=useRead<ReadOf<"events">>(view===5?`events${activityCursor?`?cursor=${encodeURIComponent(activityCursor)}`:""}`:null);
  const rejected=useRead<ReadOf<"rejections">>(view===5&&chosen?`rejections?dropId=${chosen}`:null);
  const write=useWalletWrite(()=>{catalog.reload();read.reload();ledger.reload();events.reload();rejected.reload();setForm(null);});
  const drop=read.data?.drop;
  const canSign=Boolean(wallet.address&&wallet.testnet);
  const owns=Boolean(drop&&wallet.address&&sameAddress(drop.merchant,wallet.address)&&read.data?.network==="testnet"&&canSign);
  const eventsForDrop=events.data?.items.filter(event=>!chosen||("dropId" in event.data&&sameAddress(event.data.dropId,chosen)));
  function choose(id: string){setSelect(id);setResPage(undefined);setActivityCursor(undefined);setForm(null);}
  function openDrops(){setView(1);setForm(null);requestAnimationFrame(()=>document.getElementById("studio-workspace")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"}));}
  useEffect(() => {
    const applyHash = () => {
      if (window.location.hash === "#drops") openDrops();
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);
  function manage(action: "activate_drop"|"pause_drop"|"close_drop"|"withdraw_proceeds", label: string) {
    if(!drop||!owns) return;
    if(action==="close_drop" && !window.confirm("Close this drop? New reservations will stop permanently. Existing holds may still be purchased before they expire.")) return;
    void write.submit(signer=>({action,signer,dropId:drop.id}),label);
  }
  return <Console surface="studio" eyebrow="01 / MERCHANT STUDIO" title="Merchant Studio." description="Set the rules for each drop and inspect exactly how its inventory moves." action={<div className="console-intro-actions"><Link className="button button--quiet" href="/demo" prefetch={false}>View demo</Link><WalletButton/></div>}>
    <DemoHint step="MERCHANT SIDE" title="Read the merchant workspace without a wallet" href="/guide#merchant-quickstart" linkLabel="Merchant quickstart">The Yeti drop belongs to its recorded merchant wallet, so visitors can inspect its terms, inventory and reservations here but cannot change them. Connect your own Testnet wallet to create and manage a drop as its merchant.</DemoHint>
    {!wallet.address?<div className="console-note"><Glyph name="rules" size={20}/><div><strong>Read-only preview</strong><p>The recorded Testnet drop shows the workspace without a merchant wallet.</p></div><WalletButton/></div>:!wallet.testnet?<div className="console-note"><Glyph name="wallet" size={20}/><p>Connect a Sui Testnet account to manage inventory.</p></div>:null}
    <WriteFeedback status={write.status}/>
    <div id="studio-workspace"><Tabs items={views} active={view} change={(index)=>{setView(index);setResPage(undefined);setActivityCursor(undefined);setForm(null);}} label="Merchant Studio" vertical className="studio-tabs" render={(name,i)=><><Glyph name={icons[i]} size={16}/><span>{name}</span></>}>
      <div className="studio-stack">
        {view!==1&&<div className="studio-selector"><Field name={wallet.address?"Your active selection":"Inspect a drop"}><select aria-label="Select a drop" value={chosen??""} onChange={(e)=>choose(e.target.value)}><option value="" disabled>Select a drop</option>{chosen&&!catalog.data?.items.some(d=>d.id===chosen)&&<option value={chosen}>{drop?.name??"Current drop"}</option>}{catalog.data?.items.map(d=><option value={d.id} key={d.id}>{d.name}</option>)}</select></Field><button type="button" className="button button--quiet" onClick={()=>{catalog.reload();read.reload();ledger.reload();events.reload();rejected.reload();}}>Refresh view</button></div>}
        {view===0&&<><MerchantQuickstart onOpenDrops={openDrops}/><Panel title={drop?.name??"Your inventory"} eyebrow="DROP OVERVIEW" action={drop&&<Tone state={drop.state}/>}><ReadState loading={read.loading||(!chosen&&catalog.loading)} error={read.error||catalog.error} empty={!chosen&&!catalog.loading?"No drops yet. Open Drops to create your first allocation.":undefined} onRetry={()=>{catalog.reload();read.reload();}}/>{drop&&<><MetricStrip entries={[{label:"Supply",value:drop.supply},{label:"Available",value:drop.available},{label:"Unreleased holds",value:drop.held},{label:"Sold",value:drop.sold}]}/><div className="studio-overview-art"><DropIllustration/><div><p className="eyebrow">DROP POLICY</p><dl className="data-list"><div><dt>Price</dt><dd>{sui(drop.priceMist)} SUI</dd></div><div><dt>Hold window</dt><dd>{duration(drop.holdMs)}</dd></div><div><dt>Purchase cap</dt><dd>{drop.customerCap} per wallet</dd></div></dl></div></div></>}</Panel></>}
        {view===1&&<><Panel title={wallet.address?"Your drops":"Testnet drops"} eyebrow="ALLOCATION CATALOG" action={<button type="button" className="button button--blue" disabled={!canSign} onClick={()=>setForm(form==="create"?null:"create")}><Glyph name="plus" size={14}/> Create drop</button>}>
          <ReadState loading={catalog.loading} error={catalog.error} empty={!catalog.loading&&catalog.data?.items.length===0?"No drops match this wallet on this page.":undefined} onRetry={catalog.reload}/>
          {form==="create"&&canSign&&<DropForm key="create" signer={wallet.address??""} busy={write.busy} submit={(p)=>void write.submit(()=>p,"Drop creation")}/>}
          {catalog.data?.items.map(d=><div className="record-row" key={d.id}><div className="record-main"><strong>{d.name}</strong><p>{d.available} available · {sui(d.priceMist)} SUI · {duration(d.holdMs)}</p></div><Tone state={d.state}/><button className="button" type="button" onClick={()=>{choose(d.id);setView(2);}}>Manage <Glyph name="arrow" size={14}/></button></div>)}
          <div className="pagination">{page&&<button className="button" type="button" onClick={()=>setPage(undefined)}>Newest</button>}{catalog.data?.nextCursor&&<button className="button" type="button" onClick={()=>setPage(catalog.data?.nextCursor??undefined)}>Older drops</button>}</div>
        </Panel></>}
        {view===2&&<Panel title={drop?.name??"Inventory and terms"} eyebrow="MANAGE INVENTORY" action={drop&&<Tone state={drop.state}/>}><ReadState loading={read.loading} error={read.error} empty={!chosen?"Select or create a drop first.":undefined} onRetry={read.reload}/>{drop&&<>
          <MetricStrip entries={[{label:"Total",value:drop.supply},{label:"Available",value:drop.available},{label:"Held",value:drop.held},{label:"Sold",value:drop.sold}]}/><p className="panel-text">Expired, uncleaned holds still occupy inventory. Release them from Reservations. Active holds retain their recorded prices.</p>
          {owns?<div className="panel-actions">{(drop.state==="draft"||drop.state==="paused")&&<button type="button" className="button button--blue" disabled={write.busy} onClick={()=>manage("activate_drop","Activation")}>Activate drop</button>}{drop.state==="active"&&<button type="button" className="button" disabled={write.busy} onClick={()=>manage("pause_drop","Pause")}>Pause new holds</button>}{drop.state!=="closed"&&<><button type="button" className="button" disabled={write.busy} onClick={()=>setForm(form==="edit"?null:"edit")}>{form==="edit"?"Cancel edit":"Edit terms"}</button><button type="button" className="button button--quiet" disabled={write.busy} onClick={()=>manage("close_drop","Drop closure")}>Close drop</button></>}</div>:<p className="panel-text">Only the recorded merchant can change these terms.</p>}
          {owns&&form==="edit"&&<DropForm key={drop.id} drop={drop} signer={wallet.address??""} busy={write.busy} submit={(p)=>void write.submit(()=>p,"Terms update")}/>}
        </>}</Panel>}
        {view===3&&<Panel title="Reservations" eyebrow="ACTIVE AND HISTORICAL"><ReadState loading={ledger.loading} error={ledger.error} empty={!chosen||!ledger.loading&&ledger.data?.items.length===0?"No reservation records on this page.":undefined} onRetry={ledger.reload}/>{ledger.data?.items.map(row=><div className="record-row" key={row.reservationNumber}><div className="record-main"><strong>Hold #{row.reservationNumber}</strong><p>Deadline {timestamp(row.expiresAtMs)} · {sui(row.priceMist)} SUI</p><Identifier id={row.customer} kind="customer address"/></div><Tone state={row.state}/>{row.state==="expired_pending_cleanup"&&canSign&&drop&&<button className="button" type="button" disabled={write.busy} onClick={()=>void write.submit(signer=>({action:"release_expired",signer,dropId:drop.id,customer:row.customer,reservationNumber:row.reservationNumber}),"Expiry cleanup")}>Release expired</button>}</div>)}<PageControls before={resPage} after={ledger.data?.nextCursor??undefined} change={setResPage}/></Panel>}
        {view===4&&<Panel title="Purchases and proceeds" eyebrow="SETTLED CHECKOUT" action={owns&&drop&&BigInt(drop.proceedsMist)>0n&&<button className="button button--blue" type="button" disabled={write.busy} onClick={()=>manage("withdraw_proceeds","Withdrawal")}>Withdraw proceeds</button>}>
          {drop&&<MetricStrip entries={[{label:"Units purchased",value:drop.sold},{label:"Withdrawable proceeds",value:sui(drop.proceedsMist),unit:"SUI"}]}/>}
          <ReadState loading={ledger.loading} error={ledger.error} empty={!ledger.loading&&ledger.data?.items.filter(row=>row.state==="purchased").length===0?"No purchases on this page.":undefined} onRetry={ledger.reload}/>{ledger.data?.items.filter(row=>row.state==="purchased").map(row=><div className="record-row" key={row.reservationNumber}><div className="record-main"><strong>Purchase #{row.reservationNumber}</strong><p>{sui(row.priceMist)} SUI · {timestamp(row.settledAtMs)}</p></div><Tone state="purchased"/>{row.receiptId&&<AppLink href={`/explorer?receipt=${row.receiptId}`}>Receipt</AppLink>}</div>)}<PageControls before={resPage} after={ledger.data?.nextCursor??undefined} change={setResPage}/>
        </Panel>}
        {view===5&&<><Panel title="Activity" eyebrow="SUI GRAPHQL INDEX"><ReadState loading={events.loading} error={events.error} empty={!events.loading&&eventsForDrop?.length===0?"No events for this drop on this index page.":undefined} onRetry={events.reload}/>{eventsForDrop?.map(row=><div key={`${row.digest}-${row.eventIndex}`} className="record-row"><strong>{row.name.replace(/([a-z])([A-Z])/g,"$1 $2")}</strong><AppLink href={trace(row.digest)}>Transaction</AppLink></div>)}{events.data&&<p className="panel-text mono">Checkpoint {events.data.indexCheckpoint}</p>}<PageControls before={activityCursor} after={events.data?.nextCursor??undefined} change={setActivityCursor}/></Panel><Panel title="Rejected requests" eyebrow="COMMITTED CHAIN OUTCOMES"><ReadState loading={rejected.loading} error={rejected.error} empty={!rejected.loading&&rejected.data?.items.length===0?"No committed rejections for this view.":undefined} onRetry={rejected.reload}/>{rejected.data?.items.map(row=><div className="record-row" key={row.digest}><Tone state="failed">{row.error?.code??"Rejected"}</Tone><AppLink href={trace(row.digest)}>Inspect failure</AppLink></div>)}{chosen&&<AppLink href={`/explorer?drop=${chosen}&view=rejections`}>Browse more in Protocol Explorer</AppLink>}</Panel></>}
        {view===6&&<Panel title="Drop settings" eyebrow="ON-CHAIN CONFIGURATION"><ReadState loading={read.loading} error={read.error} onRetry={read.reload}/>{drop?<dl className="data-list"><div><dt>Recorded merchant</dt><dd><Identifier id={drop.merchant} kind="merchant address"/></dd></div><div><dt>Payout address</dt><dd><Identifier id={drop.payout} kind="payout address"/></dd></div><div><dt>Network</dt><dd>{read.data?.network}</dd></div><div><dt>Current status</dt><dd><Tone state={drop.state}/></dd></div></dl>:<p className="panel-text">Select a published or draft drop to inspect its recorded configuration.</p>}</Panel>}
      </div>
    </Tabs></div>
  </Console>;
}

function PageControls({ before, after, change }: { before?: string; after?: string; change:(value?: string)=>void }) {
  return <div className="pagination">{before&&<button type="button" className="button" onClick={()=>change(undefined)}>Newest</button>}{after&&<button type="button" className="button" onClick={()=>change(after)}>Older records <Glyph name="arrow" size={13}/></button>}</div>;
}

function DropForm({ drop, signer, busy, submit }: { drop?:Drop; signer:string; busy:boolean; submit:(proposal:ProposalInput)=>void }) {
  const [error,setError]=useState("");
  function run(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");
    const fields=new FormData(event.currentTarget);
    const get=(name:string)=>String(fields.get(name)??"").trim();
    try{
      const seconds=get("hold");const supply=get("supply");const customerCap=get("cap");const priceMist=mist(get("price"));
      if(!/^[1-9]\d{0,9}$/.test(supply)||!/^[1-9]\d{0,9}$/.test(customerCap)||!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(seconds)||BigInt(priceMist)<1n) throw new Error("Enter positive quantities, duration, and price.");
      const [whole,decimal=""]=seconds.split(".");const holdMs=String(BigInt(whole)*1000n+BigInt(decimal.padEnd(3,"0")));
      if(BigInt(holdMs)<1n||BigInt(holdMs)>18_446_744_073_709_551_615n)throw new Error("The hold window is out of range.");
      const terms={name:get("name"),description:get("description"),imageUri:get("image"),priceMist,supply,customerCap,holdMs};
      if(drop)submit({action:"update_drop",signer,dropId:drop.id,...terms});
      else {const payout=get("payout");if(!addressLike(payout))throw new Error("Enter a valid payout address.");submit({action:"create_drop",signer,payout,...terms});}
    }catch(err){setError(err instanceof Error?err.message:"Check the drop fields.");}
  }
  return <form className="console-form" onSubmit={run}><Field name="Drop name"><input name="name" maxLength={120} required defaultValue={drop?.name}/></Field><Field name="Description"><textarea name="description" maxLength={1024} rows={2} defaultValue={drop?.description}/></Field><div className="form-row"><Field name="Unit price (SUI)"><input name="price" inputMode="decimal" required defaultValue={drop?sui(drop.priceMist):"0.001"}/></Field><Field name="Supply"><input name="supply" inputMode="numeric" defaultValue={drop?.supply??"12"} required/></Field><Field name="Purchases per wallet"><input name="cap" inputMode="numeric" defaultValue={drop?.customerCap??"1"} required/></Field><Field name="Hold window (seconds)"><input name="hold" inputMode="decimal" defaultValue={drop?String(Number(drop.holdMs)/1000):"300"} required/></Field></div><Field name="Image URI (optional)"><input name="image" maxLength={512} defaultValue={drop?.imageUri} placeholder="https://…"/></Field>{!drop&&<Field name="Payout address" help="This address is recorded on the drop and is not editable after creation."><input name="payout" defaultValue={signer} required spellCheck={false}/></Field>}{error&&<p role="alert" className="form-error">{error}</p>}<button className="button button--blue" disabled={busy}>{drop?"Review and sign changes":"Review and sign creation"}<Glyph name="arrow"/></button></form>;
}
