"use client";

import { createDAppKit } from "@mysten/dapp-kit-core";
import { DAppKitProvider, useCurrentAccount, useDAppKit, useWallets } from "@mysten/dapp-kit-react";
import { SuiGrpcClient } from "@mysten/sui/grpc";
import { Transaction } from "@mysten/sui/transactions";
import Link from "next/link";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { addressLike, canonical, readApi, RequestError, sameAddress, short } from "@/lib/site/api";
import type { Proposal, ProposalInput, ReadOf } from "@/lib/site/api";
import { trace } from "@/lib/site/evidence";
import { Glyph } from "./marks";

const kit = createDAppKit({ networks: ["testnet"], createClient: (network) => new SuiGrpcClient({ network, baseUrl: "https://fullnode.testnet.sui.io:443" }), autoConnect: true, storageKey: "alloca.wallet.v1", slushWalletConfig: null });
declare module "@mysten/dapp-kit-react" { interface Register { dAppKit: typeof kit; } }

export function WalletRoot({ children }: { children: ReactNode }) {
  return <DAppKitProvider dAppKit={kit}>{children}</DAppKitProvider>;
}

export function useCustomerWallet() {
  const account = useCurrentAccount();
  return { address: account ? canonical(account.address) : null, testnet: account?.chains.includes("sui:testnet") ?? false };
}

export function WalletButton() {
  const modal=useRef<HTMLDialogElement>(null);
  const kit=useDAppKit();
  const wallets=useWallets();
  const {address,testnet}=useCustomerWallet();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  return <><button type="button" className={`button ${address?"":"button--blue"}`} onClick={()=>{setError("");modal.current?.showModal();}}><Glyph name="wallet" size={16}/>{address ? short(address) : "Connect wallet"}</button>
    <dialog className="wallet-dialog" ref={modal} aria-labelledby="wallet-dialog-title" onClick={(e)=>{if (e.target===e.currentTarget) modal.current?.close();}}>
      <div className="wallet-pane"><header><div><p className="eyebrow">SUI TESTNET</p><h2 id="wallet-dialog-title">{address?"Your connected wallet":"Connect a wallet"}</h2></div><button type="button" className="icon-button" aria-label="Close wallet dialog" onClick={()=>modal.current?.close()}><Glyph name="close"/></button></header>
        {address ? <><p className="mono wrap-code">{address}</p><p>{testnet?"Your wallet signs transactions. Alloca never sees your private key.":"This account does not support Testnet. Switch networks or connect a Testnet account before signing."}</p><button type="button" className="button" disabled={busy} onClick={async()=>{setBusy(true);try{await kit.disconnectWallet();modal.current?.close();}catch{setError("Could not disconnect this wallet.");}finally{setBusy(false);}}}>Disconnect wallet</button></>
          : <><p>Choose a Sui Wallet Standard wallet. Switch to Testnet in your wallet before signing.</p>{wallets.length ? <div className="wallet-choices">{wallets.map((wallet)=><button key={wallet.name} type="button" disabled={busy} onClick={async()=>{setBusy(true);setError("");try{await kit.connectWallet({wallet});modal.current?.close();}catch(e){setError(e instanceof Error?e.message:"Connection could not be approved.");}finally{setBusy(false);}}}><Glyph name="wallet" size={18}/>{wallet.name}<Glyph name="chevron" size={15}/></button>)}</div>:<p className="wallet-empty">No compatible wallets detected. Enable a Sui wallet extension, then reopen this panel.</p>}</>}
        {error && <p role="alert" className="form-error">{error}</p>}
      </div>
    </dialog></>;
}

type WriteState = { phase: "preparing" | "signing" | "pending" | "confirmed" | "failed"; message: string; digest?: string };
export function useWalletWrite(after?: (result: { digest: string; input: ProposalInput }) => void) {
  const kit=useDAppKit();
  const wallet=useCustomerWallet();
  const lock=useRef(false);
  const [status,setStatus]=useState<WriteState>();
  const busy=status?.phase==="preparing"||status?.phase==="signing"||(status?.phase==="pending"&&lock.current);
  async function submit(build: (signer: string) => ProposalInput, label: string) {
    if (lock.current) return;
    if (!wallet.address || !wallet.testnet) { setStatus({phase:"failed",message:"Connect a Sui Testnet account before signing."}); return; }
    lock.current=true;
    let digest: string | undefined;
    try {
      const input=build(wallet.address);
      setStatus({phase:"preparing",message:`Preparing ${label.toLowerCase()}…`});
      const proposal=await readApi<Proposal>("transactions/prepare",{body:input});
      if (proposal.status!=="signature_required" || proposal.network!=="testnet" || !addressLike(proposal.packageId) || !sameAddress(proposal.expectedSigner,wallet.address)) throw new Error("The proposal doesn't match this account or Sui Testnet.");
      const connection=kit.stores.$connection.get();
      if (connection.status!=="connected" || !sameAddress(connection.account.address,wallet.address) || !connection.account.chains.includes("sui:testnet")) throw new Error("The wallet account changed. Prepare a new request.");
      const transaction=Transaction.fromKind(proposal.transactionKind);
      const move=transaction.getData().commands.filter((command)=>command.$kind==="MoveCall" && command.MoveCall.module==="protocol" && sameAddress(command.MoveCall.package,proposal.packageId));
      if (move.length!==1 || move[0].MoveCall?.function!==input.action) throw new Error("The proposal doesn't contain the expected Alloca action.");
      transaction.setSender(wallet.address);
      setStatus({phase:"signing",message:"Review and approve the transaction in your wallet."});
      const result=await kit.signAndExecuteTransaction({transaction});
      digest=(result.Transaction ?? result.FailedTransaction)?.digest;
      if (!digest) throw new Error("The wallet did not return a transaction digest.");
      setStatus({phase:"pending",message:"Submitted. Waiting for on-chain evidence…",digest});
      for(let i=0;i<5;i++) {
        try {
          const {transaction:confirmed}=await readApi<ReadOf<"transaction">>(`transactions/${digest}`);
          if(confirmed.status==="failed"){setStatus({phase:"failed",message:confirmed.error?.message??"The transaction was rejected on-chain.",digest});return;}
          setStatus({phase:"confirmed",message:`${label} confirmed on Sui Testnet.`,digest}); after?.({digest,input}); return;
        } catch(e) { if(e instanceof RequestError && ![404,429,503].includes(e.status)) throw e; }
        await new Promise((resolve)=>setTimeout(resolve,900));
      }
      setStatus({phase:"pending",message:"Not yet confirmed by the API. Check the digest in Protocol Explorer before retrying.",digest});
    } catch(e) { setStatus({phase:digest?"pending":"failed",message:digest?"The digest is known, but verification is unavailable. Inspect it before retrying.":e instanceof Error?e.message:"The action could not be prepared or signed.",digest}); }
    finally { lock.current=false; }
  }
  return { ...wallet, status, busy, submit };
}

export function WriteFeedback({ status }: { status?: WriteState }) {
  if(!status) return null;
  return <div className={`write-feedback write-feedback--${status.phase}`} role="status"><span className="status-dot"/><span>{status.message}</span>{status.digest&&<Link className="text-link" href={trace(status.digest)} prefetch={false}>Inspect transaction <Glyph name="north" size={13}/></Link>}</div>;
}
