"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { demo, trace } from "@/lib/site/evidence";
import { Glyph } from "./marks";

type Step = {
  id: string;
  time: string;
  tag: string;
  wallet: boolean;
  title: string;
  description: string;
  todo: string[];
  expect: string;
  href: string;
  cta: string;
  note?: string;
  proof?: { label: string; href: string };
};

const steps: Step[] = [
  {
    id: "drop",
    time: "20 sec",
    tag: "NO WALLET",
    wallet: false,
    title: "Open the live drop.",
    description: "Alloca separates the permission to reserve from the permission to pay. You will play both the customer and the agent to see that boundary enforced on chain.",
    todo: ["Open the Yeti Flurry Collection on Sui Testnet.", "Read the reservation terms: price, available units, purchase cap and hold window."],
    expect: "Live terms read directly from the shared Drop object on Sui Testnet. Yeti merchandise is sample inventory; these terms and counts are real.",
    href: `/store/${demo.drop}`,
    cta: "Open the live drop",
  },
  {
    id: "permit",
    time: "60 sec",
    tag: "CUSTOMER WALLET",
    wallet: true,
    title: "Grant one agent a real permission.",
    description: "Connect the customer wallet and give a different agent address permission to reserve this drop. A permit can hold inventory; it can never spend.",
    todo: [
      "Connect the customer wallet, set to Sui Testnet.",
      "Open Grant permit, paste the agent wallet address you will use in Step 03 and keep the prefilled limits.",
      "Click Review permission, check the summary, then click Review and sign permit and approve in your wallet.",
      "Copy the new permit ID from the confirmation or Agent permissions. Press Refresh if the list lags.",
    ],
    expect: "A confirmed PermitCreated transaction and an active permit showing that agent address with 1 use left. Copy the permit ID — Step 03 needs it.",
    href: `/store/${demo.drop}#permits`,
    cta: "Grant a permit",
    note: "Only have one wallet? Use the sample agent button to test the grant and revoke signatures. It cannot continue to a hold because Move requires agent and customer to be different addresses.",
  },
  {
    id: "hold",
    time: "60 sec",
    tag: "AGENT WALLET",
    wallet: true,
    title: "Let the agent place the hold.",
    description: "Switch to the agent wallet. The Agent Workbench reads the customer's permit, checks the rules and asks your agent wallet to sign one reservation. No SUI payment moves.",
    todo: [
      "Open Agent Workbench and connect the agent wallet named on the permit.",
      "Paste the permit ID from Step 02 and click Inspect permit.",
      "Check that it says Eligible, then click Review and sign reservation and approve in your wallet.",
    ],
    expect: "A confirmed ReservationCreated transaction and a hold number. One unit moves from available to held, the permit has 0 uses left, and the customer's balance is untouched.",
    href: "/gateway#agent-workbench",
    cta: "Open Agent Workbench",
    proof: { label: "Or inspect a recorded hold", href: trace(demo.reserve) },
  },
  {
    id: "pay",
    time: "45 sec",
    tag: "CUSTOMER WALLET",
    wallet: true,
    title: "Pay as the customer.",
    description: "The hold is waiting, but it is not a purchase yet. Only the customer wallet can turn it into one, at the price recorded when the agent reserved.",
    todo: [
      "Switch back to the customer wallet and open the drop.",
      "Under Your reservation, review the recorded price, deadline and countdown estimate.",
      "Click Review and pay, approve in your wallet and wait for confirmation.",
    ],
    expect: "A confirmed PurchaseCompleted transaction, a receipt in Purchase receipts and updated inventory and proceeds. The hold must still be inside its 5-minute deadline.",
    href: `/store/${demo.drop}#your-reservation`,
    cta: "Open your reservation",
    proof: { label: "Or read the recorded receipt", href: `/explorer?receipt=${demo.receipt}` },
  },
  {
    id: "evidence",
    time: "45 sec",
    tag: "NO WALLET",
    wallet: false,
    title: "Verify the public evidence.",
    description: "Every action you just took is public. Inspect your receipt and transaction, or compare them with the recorded Yeti purchase and a rejected request.",
    todo: [
      "On the drop page, open Purchase receipts and click Inspect receipt to see your receipt.",
      "Open the purchase transaction to read its digest, sender and events in Protocol Explorer.",
      "Optional: open the recorded rejected duplicate to see the contract refuse a second hold.",
    ],
    expect: "A receipt owned by the customer, linked to its confirmed purchase digest. Explorer labels direct chain reads separately from indexed history.",
    href: `/store/${demo.drop}#receipts`,
    cta: "Open purchase receipts",
    proof: { label: "Compare with a rejected hold", href: trace(demo.duplicate) },
  },
];

const storageKey = "alloca.demo.progress.v1";

export function DemoGuide() {
  const [done, setDone] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setDone(parsed.filter((value): value is string => typeof value === "string" && steps.some((step) => step.id === value)));
      }
    } catch { /* progress is optional */ }
    setLoaded(true);
  }, []);

  function toggle(id: string) {
    setDone((current) => {
      const next = current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
      try { window.localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* ignore private-mode failures */ }
      return next;
    });
  }

  function reset() {
    setDone([]);
    try { window.localStorage.removeItem(storageKey); } catch { /* ignore */ }
  }

  const completed = done.length;
  const percent = Math.round((completed / steps.length) * 100);

  return (
    <div className="demo-guide">
      <div className="demo-progress">
        <div>
          <p className="eyebrow">YOUR PROGRESS</p>
          <p aria-live="polite"><strong>{completed} of {steps.length}</strong> steps marked</p>
        </div>
        <div className="demo-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={completed} aria-label="Demo progress"><span style={{ width: `${percent}%` }} /></div>
        <button type="button" className="button button--quiet" onClick={reset} disabled={!loaded || completed === 0}>Reset progress</button>
      </div>

      <ol className="demo-steps">
        {steps.map((step, index) => {
          const isDone = done.includes(step.id);
          return (
            <li className={`demo-step${isDone ? " demo-step--done" : ""}`} id={`step-${step.id}`} key={step.id}>
              <div className="demo-marker" aria-hidden="true">{isDone ? <Glyph name="check" size={19} /> : String(index + 1).padStart(2, "0")}</div>
              <div className="demo-step-body">
                <div className="demo-step-meta"><span>{step.time}</span><span className={`demo-tag ${step.wallet ? "demo-tag--wallet" : ""}`}>{step.tag}</span></div>
                <h2>{step.title}</h2>
                <p>{step.description}</p>
                <ol className="demo-todo">{step.todo.map((item, i) => <li key={item}><span aria-hidden="true">{i + 1}</span>{item}</li>)}</ol>
                <p className="demo-expect"><strong>You should see</strong>{step.expect}</p>
                {step.note && <p className="demo-note">{step.note}</p>}
                <div className="demo-step-actions">
                  <Link className="button button--blue" href={step.href} prefetch={false}>{step.cta} <Glyph name="north" size={13} /></Link>
                  <button type="button" className="button button--quiet" aria-pressed={isDone} onClick={() => toggle(step.id)}>{isDone ? "Mark not done" : "Mark step done"} <Glyph name="check" size={14} /></button>
                  {step.proof && <Link className="demo-proof-link" href={step.proof.href} prefetch={false}>{step.proof.label} <Glyph name="arrow" size={13} /></Link>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
