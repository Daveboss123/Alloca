"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Glyph } from "./marks";
import { short } from "@/lib/site/api";

export const stateLabel = (state: string) => ({ active:"Active", draft:"Draft", paused:"Paused", closed:"Closed", expired_pending_cleanup:"Expired · awaiting cleanup", expired_released:"Released after expiry", customer_released:"Released by customer", purchased:"Purchased", exhausted:"Exhausted", expired:"Expired", revoked:"Revoked", confirmed:"Confirmed", failed:"Rejected on-chain" }[state] ?? state.replaceAll("_", " "));

export function Tone({ state, children }: { state: string; children?: ReactNode }) { return <span className={`tone tone--${state}`}>{children ?? stateLabel(state)}</span>; }
export function Copy({ value, name = "Copy", className = "", compact = false }: { value: string; name?: string; className?: string; compact?: boolean }) {
  const [note, setNote] = useState("");
  return <span className={`copy-inline ${className}`}><button type="button" className={compact ? "icon-button" : "button"} aria-label={name} title={name} onClick={async()=>{
    try { await navigator.clipboard.writeText(value); setNote("Copied"); } catch { setNote("Could not copy. Select and copy the text instead."); }
  }}><Glyph name={note === "Copied" ? "check" : "copy"} size={14}/>{!compact && (note === "Copied" ? "Copied" : name)}</button><span role="status" className={note.startsWith("Could not") ? "copy-error" : "sr-only"}>{note}</span></span>;
}
export function Identifier({ id, href, kind = "identifier" }: { id: string; href?: string | null; kind?: string }) {
  return <span className="identifier"><span title={id} className="mono">{short(id)}</span><Copy compact value={id} name={`Copy ${kind}`}/>{href && <a className="icon-button" href={href} target="_blank" rel="noopener noreferrer" aria-label={`View ${kind} on SuiScan`}><Glyph name="north" size={14}/></a>}</span>;
}
export function ReadState({ loading, error, empty, onRetry }: { loading?: boolean; error?: string; empty?: string; onRetry?: () => void }) {
  if (!loading && !error && !empty) return null;
  return <div className={`read-state ${error ? "read-state--error" : ""}`} role="status"><span className={`status-dot ${loading ? "" : "status-dot--hollow"}`}/><span>{error || (loading ? "Reading chain state…" : empty)}</span>{error && onRetry && <button type="button" className="button button--quiet" onClick={onRetry}>Retry</button>}</div>;
}

export function Tabs({ items, active, change, label, className = "", vertical = false, render, children }: {
  items: readonly string[]; active: number; change: (value: number) => void; label: string; className?: string; vertical?: boolean; render?: (name: string, index: number) => ReactNode; children: ReactNode;
}) {
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [engaged,setEngaged]=useState(false);
  const choose=(index:number)=>{if(index===active)return;setEngaged(true);change(index);};
  return <div className={`tabs ${className}`}>
    <div className="tab-list" role="tablist" aria-label={label} aria-orientation={vertical ? "vertical" : "horizontal"}>{items.map((name,i)=><button key={name} type="button" id={`${id}-tab-${i}`} aria-selected={active === i} aria-controls={`${id}-panel`} role="tab" tabIndex={active === i ? 0 : -1} ref={(element)=>{buttons.current[i]=element;}} onClick={()=>choose(i)} onKeyDown={(event)=>{
      const delta=event.key==="ArrowRight" || event.key==="ArrowDown" ? 1 : event.key==="ArrowLeft" || event.key==="ArrowUp" ? -1 : 0;
      const next=event.key==="Home"?0:event.key==="End"?items.length-1:delta?(i+delta+items.length)%items.length:-1;
      if (next < 0) return;
      event.preventDefault(); choose(next); buttons.current[next]?.focus();
    }}>{render ? render(name,i) : name}</button>)}</div>
    <div className="tab-panel" role="tabpanel" tabIndex={0} id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`} data-engaged={engaged || undefined}>{children}</div>
  </div>;
}

export function AppLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="text-link" prefetch={false}>{children}<Glyph name="arrow" size={14}/></Link>;
}
