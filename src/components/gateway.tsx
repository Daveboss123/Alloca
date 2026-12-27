"use client";

import { useEffect, useState } from "react";
import { addressLike, digestLike, readApi } from "@/lib/site/api";
import { demo, trace } from "@/lib/site/evidence";
import { AgentWorkbench } from "./agent-workbench";
import { Console, DemoHint, Field, Panel } from "./console";
import { DeveloperPanel } from "./landing-interactions";
import { Glyph } from "./marks";
import { McpWorkflowPanel } from "./mcp-workflow";
import { AppLink, Copy, ReadState, Tone } from "./ui";
import { WalletRoot } from "./wallet";

export const toolList=[
  ["list_drops","Read","Discover active drops, optionally filtered by merchant."], ["get_drop_details","Read","Read prices, supply and the shared inventory state."],
  ["get_drop_policy","Read","Read a drop's reservation and checkout constraints."], ["inspect_agent_permit","Read","Inspect scope, expiry, usage and revocation."],
  ["check_reservation_eligibility","Advisory","Check the request against current chain data without holding stock."], ["reserve_drop_item","Prepare","Build an unsigned hold for the authorised agent's wallet."],
  ["get_reservation_status","Read","Read the live state of one hold by drop and number."], ["release_expired_reservation","Prepare","Build an unsigned cleanup transaction for an expired hold."],
  ["get_transaction_details","Verify","Read actual chain results or verify a reservation against its expected scope."],
] as const;

const operations = ["List active drops","Read drop policy","Inspect permit","Check eligibility","Prepare an unsigned hold","Verify a reservation"] as const;

export function Gateway() {
  return <WalletRoot><GatewayBody/></WalletRoot>;
}

function GatewayBody() {
  const [origin,setOrigin]=useState("");
  const [op,setOp]=useState(0);
  const [result,setResult]=useState<string>();
  const [error,setError]=useState<string>();
  const [busy,setBusy]=useState(false);
  useEffect(()=>{setOrigin(window.location.origin);},[]);
  const endpoint=`${origin}/api/mcp`;
  return <Console surface="gateway" eyebrow="03 / AGENT GATEWAY" title="An integration, not a chatbot." description="Discover inventory, check a grant, and prepare a hold. Your agent signs with its own authorised wallet." action={<AppLink href="/docs">API documentation</AppLink>}>
    <DemoHint step="DEMO STEP 03" title="Let the agent place the hold" href="/demo#step-hold" linkLabel="Open demo step">Connect the agent wallet, paste the customer&apos;s permit below and sign one hold. No payment moves. Visitors start at Step 01 in the demo; the rest of this page tests reads and unsigned proposals.</DemoHint>
    <div className="console-two gateway-top"><Panel title="Connect via MCP" eyebrow="STREAMABLE HTTP"><p className="panel-text">Add this server to a Streamable HTTP–compatible MCP client. Initialise it and list the real tools.</p><div className="endpoint-line"><code className="wrap-code">{endpoint}</code><Copy value={endpoint} name="Copy MCP URL" compact/></div><ol className="simple-steps"><li>Read a drop and its reservation policy.</li><li>Check the supplied permit and request a proposal.</li><li>Review, sign locally, submit, and verify the digest.</li></ol></Panel><Panel title="The signing boundary" eyebrow="RESERVATION ONLY"><div className="gateway-boundary"><Glyph name="terminal" size={23}/><span>Agent runtime</span><Glyph name="arrow" size={14}/><span>Unsigned proposal</span></div><p className="panel-text">Connect using the agent&apos;s own signer outside Alloca. A successful preparation is not a confirmed reservation. It never authorises customer payment.</p><AppLink href={trace(demo.reserve)}>Inspect a confirmed integration run</AppLink></Panel></div>
    <AgentWorkbench/>
    <Panel title="Available MCP tools" eyebrow="LIVE PROTOCOL INTERFACE"><div className="tool-list">{toolList.map(([name,kind,text])=><div key={name}><code className="wrap-code">{name}</code><Tone state={kind==="Prepare"?"held":"active"}>{kind}</Tone><p>{text}</p></div>)}</div></Panel>
    <Panel title="Complete MCP workflow" eyebrow="CONNECT → READ → PREPARE → SIGN → VERIFY"><p className="panel-text">A complete copyable example for an external AI agent. It uses the actual nine tools and the pinned <code>@modelcontextprotocol/sdk@1.32.2</code> Streamable HTTP client. The server only reads chain data, prepares unsigned transactions and verifies evidence — it never holds a key or signs for the agent.</p><ol className="simple-steps mcp-boundary-steps"><li><strong>Connect and discover.</strong> List the nine real tools.</li><li><strong>Read and prepare.</strong> Inspect the drop, policy and permit; run the advisory eligibility check; obtain an unsigned reservation proposal.</li><li><strong>Sign as the agent.</strong> Reconstruct the transaction in the agent runtime with the authorised agent signer and submit it.</li><li><strong>Verify.</strong> Call <code>get_transaction_details</code> with the digest and the exact original <code>reservationRequest</code>. Only <code>status: &quot;confirmed&quot;</code> with <code>reservationMatched: true</code> proves the hold.</li></ol><McpWorkflowPanel/></Panel>
    <Panel title="Try the actual API" eyebrow="READS AND UNSIGNED PROPOSALS"><p className="panel-text">These browser tests call the live REST API directly. They can read state, check eligibility, verify evidence and prepare an unsigned hold — but they never sign or submit. Use the Agent Workbench above to sign a hold in the browser, or connect an MCP client for automation.</p><div className="gateway-query"><form className="console-form" onSubmit={async (event)=>{
      event.preventDefault(); setResult(undefined);setError(undefined);setBusy(true);
      const fields=new FormData(event.currentTarget), text=(key:string)=>String(fields.get(key)??"").trim();
      try { let path="drops?state=active", body:unknown;
        if(op===1){if(!addressLike(text("dropId")))throw new Error("Enter a valid Drop ID.");path=`drops/${encodeURIComponent(text("dropId"))}/policy`;}
        if(op===2){if(!addressLike(text("permitId")))throw new Error("Enter a valid Permit ID.");path=`permits/${encodeURIComponent(text("permitId"))}`;}
        if(op>=3){const request={dropId:text("dropId"),permitId:text("permitId"),customer:text("customer"),agent:text("agent")};if(Object.values(request).some(v=>!addressLike(v)))throw new Error("Enter valid Sui IDs and addresses for the requested scope.");path=op===3?"reservations/eligibility":op===4?"reservations/prepare":"reservations/verify";body=request;if(op===5){const digest=text("digest");if(!digestLike(digest))throw new Error("Enter a valid transaction digest.");body={...request,digest};}}
        const data=await readApi(path,{body});setResult(JSON.stringify(data,null,2));
      }catch(e){setError(e instanceof Error?e.message:"The API was unavailable.");}finally{setBusy(false);}
    }}><Field name="Operation"><select value={op} onChange={(event)=>{setOp(Number(event.target.value));setResult(undefined);setError(undefined);}}>{operations.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></Field>
      {(op===1||op>=3)&&<Field name="Drop ID"><input key="drop" name="dropId" defaultValue={demo.drop} required spellCheck={false}/></Field>}
      {op>=2&&<Field name="Permit ID"><input key="permit" name="permitId" defaultValue={demo.permit} required spellCheck={false}/></Field>}
      {op>=3&&<><Field name="Customer address"><input name="customer" defaultValue={demo.customer} required spellCheck={false}/></Field><Field name="Agent address"><input name="agent" defaultValue={demo.agent} required spellCheck={false}/></Field></>}
      {op===5&&<Field name="Transaction digest"><input name="digest" defaultValue={demo.reserve} required spellCheck={false}/></Field>}
      {op>=3&&<p className="panel-text">Prefilled values point to a historic Testnet reservation. Use a current permit to prepare a new hold.</p>}
      <button className="button button--blue" disabled={busy}>{op===4?"Prepare transaction":"Run request"} <Glyph name="arrow" size={15}/></button>
    </form><div className="gateway-response"><div className="stage-caption eyebrow"><span>API RESPONSE</span>{result&&<Copy compact name="Copy API response" value={result}/>}</div>{result?<pre aria-label="API response" tabIndex={0}><code>{result}</code></pre>:<ReadState loading={busy} error={error} empty={!busy&&!error?"Results appear here after a real request.":undefined}/>}</div></div></Panel>
    <Panel title="Integration examples" eyebrow="REST / TYPESCRIPT / MCP"><DeveloperPanel/></Panel>
  </Console>;
}
