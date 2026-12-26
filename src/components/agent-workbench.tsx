"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { addressLike, readApi, sameAddress, short, sui, timestamp } from "@/lib/site/api";
import type { ProposalInput, ReadOf } from "@/lib/site/api";
import { trace } from "@/lib/site/evidence";
import { useRead } from "@/lib/site/use-read";
import { Field, Panel } from "./console";
import { Glyph } from "./marks";
import { Identifier, ReadState, Tone } from "./ui";
import { useCustomerWallet, useWalletWrite, WalletButton, WriteFeedback } from "./wallet";

type EligibilityState =
  | { phase: "loading" }
  | { phase: "ready"; data: ReadOf<"eligibility"> }
  | { phase: "error"; message: string };

export function AgentWorkbench() {
  const wallet = useCustomerWallet();
  const [permitInput, setPermitInput] = useState("");
  const [lookup, setLookup] = useState("");
  const [formError, setFormError] = useState("");
  const [eligibility, setEligibility] = useState<EligibilityState>();
  const [verified, setVerified] = useState<ReadOf<"verifyReservation">>();
  const [verifyError, setVerifyError] = useState("");
  const permitRead = useRead<ReadOf<"permit">>(lookup ? `permits/${lookup}` : null);
  const permit = permitRead.data?.permit;
  const dropRead = useRead<ReadOf<"drop">>(permit ? `drops/${permit.dropId}` : null);
  const drop = dropRead.data?.drop;
  const isAgent = Boolean(permit && wallet.address && sameAddress(permit.agent, wallet.address));

  const write = useWalletWrite(({ digest, input }) => {
    if (input.action !== "reserve") return;
    setVerified(undefined);
    setVerifyError("");
    readApi<ReadOf<"verifyReservation">>("reservations/verify", {
      body: { digest, dropId: input.dropId, permitId: input.permitId, customer: input.customer, agent: input.agent },
    }).then((data) => {
      setVerified(data);
      permitRead.reload();
      dropRead.reload();
    }).catch((error: unknown) => {
      setVerifyError(error instanceof Error ? error.message : "The exact reservation could not be verified.");
    });
  });

  useEffect(() => {
    if (!permit) { setEligibility(undefined); return; }
    let live = true;
    setEligibility({ phase: "loading" });
    readApi<ReadOf<"eligibility">>("reservations/eligibility", {
      body: { dropId: permit.dropId, permitId: permit.id, customer: permit.customer, agent: permit.agent },
    }).then((data) => {
      if (live) setEligibility({ phase: "ready", data });
    }).catch((error: unknown) => {
      if (live) setEligibility({ phase: "error", message: error instanceof Error ? error.message : "Eligibility could not be checked." });
    });
    return () => { live = false; };
    // Re-run only when a fresh permit read arrives (new lookup or reload after a hold).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permitRead.data]);

  function inspect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = permitInput.trim();
    if (!addressLike(value)) { setFormError("Enter a valid Sui permit ID."); return; }
    setFormError("");
    setEligibility(undefined);
    setVerified(undefined);
    setVerifyError("");
    setLookup(value);
    permitRead.reload();
  }

  function sign() {
    if (!permit) return;
    setVerified(undefined);
    setVerifyError("");
    void write.submit((signer): ProposalInput => ({
      action: "reserve", dropId: permit.dropId, permitId: permit.id, customer: permit.customer, agent: signer,
    }), "Agent reservation");
  }

  const check = eligibility?.phase === "ready" ? eligibility.data : undefined;
  const canSign = Boolean(permit?.status === "active" && isAgent && wallet.testnet && check?.eligible && !write.busy);
  const hold = verified?.reservation;

  return <Panel id="agent-workbench" title="Agent Workbench" eyebrow="LIVE HOLD / AGENT WALLET SIGNS" action={<WalletButton/>}>
    <p className="panel-text">Act as the agent here. Paste a customer&apos;s permit, inspect its scope, and sign one reservation with the authorised agent wallet. This creates a hold — it never moves the customer&apos;s SUI.</p>
    <p className="panel-text panel-small workbench-help">Need a permit? <Link className="text-link" href="/store" prefetch={false}>Open the Storefront</Link>, connect the customer wallet and grant one on a drop. The permit ID appears under Agent permissions. Sample or historic permits can be inspected before you connect.</p>
    <form className="console-form workbench-form" onSubmit={inspect}>
      <Field name="Customer permit ID" help="Paste the 0x… permit ID copied from Agent permissions in the Storefront."><input value={permitInput} onChange={(event) => setPermitInput(event.target.value)} required placeholder="0x…" spellCheck={false} autoComplete="off" className="mono" /></Field>
      <button className="button button--blue" disabled={permitRead.loading}>Inspect permit <Glyph name="arrow" size={15}/></button>
    </form>
    {formError && <p className="form-error" role="alert">{formError}</p>}
    <ReadState loading={permitRead.loading && Boolean(lookup)} error={permitRead.error} onRetry={permitRead.reload}/>

    {permit && <>
      <div className="workbench-permit">
        <div className="card-line"><Tone state={permit.status}/><Identifier id={permit.id} href={permit.explorerUrl} kind="permit ID"/></div>
        <dl className="data-list">
          <div><dt>Drop</dt><dd>{drop ? <Link className="text-link" href={`/store/${permit.dropId}`} prefetch={false}>{drop.name}</Link> : <Identifier id={permit.dropId} kind="drop ID"/>}</dd></div>
          <div><dt>Customer</dt><dd><Identifier id={permit.customer} kind="customer address"/></dd></div>
          <div><dt>Authorised agent</dt><dd><Identifier id={permit.agent} kind="agent address"/></dd></div>
          <div><dt>Price ceiling</dt><dd>{sui(permit.maxPriceMist)} SUI{drop ? ` · current price ${sui(drop.priceMist)} SUI` : ""}</dd></div>
          <div><dt>Uses left</dt><dd>{permit.remaining} of {permit.usageLimit}</dd></div>
          <div><dt>Expires</dt><dd>{timestamp(permit.expiresAtMs)}</dd></div>
        </dl>
      </div>

      {permit.status !== "active" && !verified?.reservationMatched && <div className="console-note workbench-note"><Glyph name="rules" size={20}/><div><strong>This permit cannot place a new hold.</strong><p>Its status is {permit.status}. Ask the customer to grant a fresh permit, then inspect that permit ID here.</p></div></div>}

      {permit.status === "active" && <>
        {!wallet.address && <div className="console-note workbench-note"><Glyph name="wallet" size={20}/><div><strong>Connect the agent wallet to sign.</strong><p>Use the exact agent address named on the permit — not the customer wallet. You can inspect the permit before connecting.</p></div><WalletButton/></div>}
        {wallet.address && !wallet.testnet && <div className="console-note workbench-note"><Glyph name="wallet" size={20}/><p>Switch the connected account to Sui Testnet before signing.</p></div>}
        {wallet.address && wallet.testnet && !isAgent && <div className="console-note workbench-note"><Glyph name="wallet" size={20}/><div><strong>Wrong wallet for this permit.</strong><p>Connected: <span className="mono">{short(wallet.address)}</span>. Authorised agent: <span className="mono">{short(permit.agent)}</span>. Switch to the agent wallet, then return to this tab.</p></div></div>}

        {eligibility?.phase === "loading" && <div className="read-state" role="status"><span className="status-dot"/>Checking whether this hold is allowed…</div>}
        {eligibility?.phase === "error" && <p className="form-error" role="alert">{eligibility.message}</p>}
        {check && !check.eligible && <div className="workbench-block" role="status"><Tone state="failed">{check.error?.code ?? "Not eligible"}</Tone><p>{check.error?.message ?? "The protocol rules do not allow this hold right now."}</p></div>}
        {check?.eligible && <div className="workbench-ready" role="status"><span className="status-dot"/><div><strong>Eligible to reserve.</strong><p>Advisory check passed against live chain state. Your signature is still required; Move has the final say.</p></div></div>}

        <div className="workbench-action">
          <button type="button" className="button button--blue" disabled={!canSign} onClick={sign}>{write.busy ? "Waiting for wallet…" : "Review and sign reservation"} <Glyph name="arrow" size={15}/></button>
          <span className="panel-text panel-small">Expected signer: this permit&apos;s authorised agent. No payment leaves the customer&apos;s wallet.</span>
        </div>
        <WriteFeedback status={write.status}/>
      </>}

      {verifyError && <p className="form-error" role="alert">The transaction may have succeeded, but exact reservation verification failed: {verifyError}. Inspect the digest before retrying.</p>}
      {verified?.reservationMatched && hold && <div className="workbench-success" role="status">
        <p className="eyebrow"><span className="status-dot"/> RESERVATION CONFIRMED ON TESTNET</p>
        <h3>Hold #{hold.reservationNumber} is on chain.</h3>
        <p>The agent&apos;s signature set one unit aside. No payment has been taken. The customer can now pay the locked price before the hold expires.</p>
        <dl className="data-list">
          <div><dt>Recorded price</dt><dd>{sui(hold.priceMist)} SUI</dd></div>
          <div><dt>Hold expires</dt><dd>{timestamp(hold.expiresAtMs)}</dd></div>
          <div><dt>Transaction</dt><dd><Identifier id={verified.transaction.digest} href={verified.transaction.explorerUrl} kind="reservation transaction digest"/></dd></div>
        </dl>
        <div className="panel-actions">
          <Link className="button button--blue" href={`/store/${permit.dropId}#your-reservation`} prefetch={false}>Customer: review and pay <Glyph name="north" size={13}/></Link>
          <Link className="text-link" href={trace(verified.transaction.digest)} prefetch={false}>Inspect reservation transaction <Glyph name="arrow" size={14}/></Link>
        </div>
      </div>}
    </>}
  </Panel>;
}
