import { suiFaucet, suiWalletGuide } from "@/lib/site/evidence";
import { Glyph } from "./marks";

/**
 * Reusable wallet setup block for the Demo and Guide pages.
 * The wallet and faucet links are official Sui resources checked on 27 December 2026.
 */
export function WalletSetup() {
  return <div className="wallet-setup" id="before-you-start">
    <div className="wallet-setup-head">
      <div>
        <p className="eyebrow">BEFORE YOU START</p>
        <h2>Two Testnet wallets. One real run.</h2>
      </div>
      <p>The complete live reservation and purchase uses two different Sui wallet addresses. Both must be on <strong>Sui Testnet</strong> and hold a small amount of Testnet SUI for gas. The read-only proof path on this page needs no wallet at all.</p>
    </div>
    <div className="wallet-setup-roles">
      <article>
        <p className="eyebrow">CUSTOMER WALLET</p>
        <h3>Signs permission and payment</h3>
        <p>Creates and revokes the agent permit, then signs the final purchase at the recorded price.</p>
        <span className="wallet-setup-role-note">Used in demo steps 02 and 04</span>
      </article>
      <article>
        <p className="eyebrow">AGENT WALLET</p>
        <h3>Signs the reservation</h3>
        <p>Uses the exact address authorised by the customer to sign a hold in the Agent Workbench or an MCP client.</p>
        <span className="wallet-setup-role-note">Used in demo step 03</span>
      </article>
    </div>
    <div className="wallet-setup-notes">
      <p><strong>Why two wallets?</strong> The Move contract requires the customer and agent addresses to be different. One wallet cannot play both roles. Two browser profiles or two wallet extensions is the easiest setup.</p>
      <p><strong>Stay on Testnet.</strong> Testnet SUI has no real value. Alloca never asks for a seed phrase or private key, and this website never signs a transaction for you.</p>
    </div>
    <div className="wallet-setup-links">
      <a className="button button--paper" href={suiWalletGuide} target="_blank" rel="noopener noreferrer">Find a Sui wallet <Glyph name="north" size={13}/></a>
      <a className="button" href={suiFaucet} target="_blank" rel="noopener noreferrer">Open the Testnet faucet <Glyph name="north" size={13}/></a>
      <span className="wallet-setup-link-note">Official Sui wallet discovery and Testnet faucet. Both open in a new tab.</span>
    </div>
  </div>;
}
