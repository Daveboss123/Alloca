"use client";

import Link from "next/link";
import { Glyph } from "./marks";

const steps = [
  "Connect a Sui Testnet wallet.",
  "Open the Drops area in Merchant Studio.",
  "Choose Create drop.",
  "Set the name, description, unit price, supply, purchases per wallet and hold window.",
  "Confirm the payout address. It is recorded at creation and cannot be edited later.",
  "Review and sign the creation transaction in your wallet.",
  "Open Inventory and activate the drop.",
  "Inspect Reservations and Purchases as they occur.",
  "Withdraw proceeds from Purchases and proceeds using the merchant wallet.",
] as const;

export function MerchantQuickstart({ onOpenDrops }: { onOpenDrops?: () => void }) {
  return <section className="merchant-quickstart" id="merchant-quickstart" aria-labelledby="merchant-quickstart-title">
    <div className="merchant-quickstart-head">
      <div><p className="eyebrow">MERCHANT QUICKSTART</p><h2 id="merchant-quickstart-title">Open your own drop in nine steps.</h2></div>
      <p>Merchant Studio already supports real creation, activation, reservation cleanup and withdrawal on Sui Testnet. Use the seeded Yeti Flurry Collection to inspect the workspace, then connect your own wallet to create and manage a new drop.</p>
    </div>
    <ol className="merchant-quickstart-steps">
      {steps.map((step, index) => <li key={step}><span className="mono" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><p>{step}</p></li>)}
    </ol>
    <div className="merchant-quickstart-foot">
      <p><strong>Ownership and limits.</strong> Only the wallet recorded as the drop&apos;s merchant can edit its terms, pause or close it, release expired holds or withdraw proceeds. The seeded Yeti drop is read-only for visitors unless they control its recorded merchant address.</p>
      {onOpenDrops
        ? <button type="button" className="button button--blue" onClick={onOpenDrops}>Open Drops <Glyph name="arrow" size={14}/></button>
        : <Link className="button button--blue" href="/studio#drops" prefetch={false}>Open Merchant Studio <Glyph name="north" size={13}/></Link>}
    </div>
  </section>;
}
