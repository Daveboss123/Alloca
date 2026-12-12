"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { demo } from "@/lib/site/evidence";
import { Glyph } from "./marks";

type Step = {
  id: string;
  time: string;
  wallet: boolean;
  title: string;
  description: string;
  todo: string[];
  expect: string;
  href: string;
  cta: string;
};

const steps: Step[] = [
  {
    id: "model",
    time: "20 sec",
    wallet: false,
    title: "Start with the one rule.",
    description: "Alloca separates the permission to reserve from the permission to pay.",
    todo: ["Read the hero: agents reserve inventory; customers keep payment.", "Open The permission boundary just below it."],
    expect: "A diagram showing the agent stopping at a hold, before any spending authority.",
    href: "/#product",
    cta: "See the boundary",
  },
  {
    id: "drop",
    time: "45 sec",
    wallet: false,
    title: "Open a live drop.",
    description: "This is real Sui Testnet state, not a screenshot or a mock.",
    todo: ["Open the Yeti Flurry drop.", "Check its price, availability, purchase cap and hold window."],
    expect: "Terms read directly from the shared Drop object, including current availability.",
    href: `/store/${demo.drop}`,
    cta: "Open the live drop",
  },
  {
    id: "receipt",
    time: "45 sec",
    wallet: false,
    title: "Inspect a completed purchase.",
    description: "The fastest way to see that the protocol actually settles is to read its receipt.",
    todo: ["Open the receipt below.", "Compare the customer, amount, hold number and purchase digest.", "Open the purchase transaction."],
    expect: "A confirmed Testnet receipt linked to its transaction and on-chain events.",
    href: `/explorer?receipt=${demo.receipt}`,
    cta: "Open the receipt",
  },
  {
    id: "api",
    time: "60 sec",
    wallet: false,
    title: "Call the protocol yourself.",
    description: "The Agent Gateway runs the same REST API an external agent would use.",
    todo: ["Press Run request for a live catalog read.", "Choose Verify a reservation and run the prefilled check."],
    expect: "Live JSON from the API, ending with reservationMatched: true for the recorded hold.",
    href: "/gateway",
    cta: "Run a real request",
  },
  {
    id: "wallet",
    time: "90 sec",
    wallet: true,
    title: "Make a real signature.",
    description: "The last step is a genuine Testnet write from your own wallet.",
    todo: [
      "Open the drop and connect a Sui Testnet wallet.",
      "Grant a permit. If you only have one wallet, use the sample agent address.",
      "Approve it in your wallet, wait for confirmation, then revoke the permit.",
    ],
    expect: "Two confirmed Testnet transactions and a permit record you can reopen in Protocol Explorer.",
    href: `/store/${demo.drop}#permits`,
    cta: "Connect and sign",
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
        <div className="demo-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={completed} aria-label="Walkthrough progress"><span style={{ width: `${percent}%` }} /></div>
        <button type="button" className="button button--quiet" onClick={reset} disabled={!loaded || completed === 0}>Reset progress</button>
      </div>

      <ol className="demo-steps">
        {steps.map((step, index) => {
          const isDone = done.includes(step.id);
          return (
            <li className={`demo-step${isDone ? " demo-step--done" : ""}`} id={`step-${step.id}`} key={step.id}>
              <div className="demo-marker" aria-hidden="true">{isDone ? <Glyph name="check" size={19} /> : String(index + 1).padStart(2, "0")}</div>
              <div className="demo-step-body">
                <div className="demo-step-meta"><span>{step.time}</span><span className={`demo-tag ${step.wallet ? "demo-tag--wallet" : ""}`}>{step.wallet ? "WALLET" : "NO WALLET"}</span></div>
                <h2>{step.title}</h2>
                <p>{step.description}</p>
                <ol className="demo-todo">{step.todo.map((item, i) => <li key={item}><span aria-hidden="true">{i + 1}</span>{item}</li>)}</ol>
                <p className="demo-expect"><strong>You should see</strong>{step.expect}</p>
                <div className="demo-step-actions">
                  <Link className="button button--blue" href={step.href} prefetch={false}>{step.cta} <Glyph name="north" size={13} /></Link>
                  <button type="button" className="button button--quiet" aria-pressed={isDone} onClick={() => toggle(step.id)}>{isDone ? "Mark not done" : "Mark step done"} <Glyph name="check" size={14} /></button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
