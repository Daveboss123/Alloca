# Manual browser-wallet QA runbook

**Status on 27 December 2026: partially completed.** A real browser wallet extension completed the one-wallet **permit grant and revoke** journey with customer wallet `0xbd1ded1521026ecd67d10bc1db5adee1bf88d883723973d2c72be5679e797797` and the sample agent address on 26 December 2026. The confirmed Testnet evidence is recorded below. The full **two-wallet** journey — a real agent wallet signing a hold and the customer wallet purchasing before expiry — has not yet been evidenced in the browser; no reservation or receipt exists for that customer wallet on the Yeti drop. Do not mark the full journey as passed until a human completes the remaining steps against the public deployment.

- Public site: **https://alloca-app.vercel.app**
- Live drop: `0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225`
- Network: **Sui Testnet only**. Never use mainnet or real funds.
- Official wallet discovery: https://www.sui.io/get-started
- Official Testnet faucet: https://faucet.sui.io/
- **Never share a seed phrase or private key with Alloca, the tester, or this document.** Alloca never asks for either.

## Prerequisites

1. A desktop browser with two distinct Sui Testnet wallet addresses available. The easiest setup is two browser profiles or two wallet extensions: one **customer** wallet and one **agent** wallet.
2. Both wallets switched to **Sui Testnet** and funded with a small amount of free Testnet SUI from https://faucet.sui.io/.
3. Confirm the two addresses are different. The Move contract rejects a permit where `agent == customer`.
4. Optional: a second browser profile keeps the customer and agent sessions separate so you can switch roles without disconnecting. Using one profile is also fine if you disconnect and reconnect the correct wallet at each switch.
5. Keep the Protocol Explorer and a blank evidence table ready. Transaction digests, the permit ID and the receipt ID are public and safe to record. Do not record seed phrases or private keys.

## Recorded real-wallet run — permit grant and revoke (26 December 2026)

Observed through the public API on 27 December 2026:

| Field | Confirmed value |
|---|---|
| Network | Sui Testnet |
| Customer browser wallet | `0xbd1ded1521026ecd67d10bc1db5adee1bf88d883723973d2c72be5679e797797` |
| Agent address on permit | Sample agent `0x8e0bed84e791666dd42ef454af27cb8f92895c1a358fbc187f94871b6a6de509` |
| Drop | Yeti Flurry Collection `0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225` |
| Permit ID | `0x0bac349a86fdbfaa993c7970be76a3dfe38a9b68918d0e8460d5f5f3ab9dc322` |
| Permit creation digest | `56PoYS4DMutiHNB6gqo28Jj7t9fwLpUUpJyQu3tS8Nsw` — confirmed, `PermitCreated` |
| Permit revocation digest | `7mTqLtb3jyDhhA5i3aFumM6xJXgxfURxLc9pjLGrELYD` — confirmed, `PermitRevoked` |
| Permit limits | Max price `0.001 SUI`, one allowed use, expired at `1798278917952`; final status `revoked` |
| Reservation / receipt for this customer on this drop | None at the time checked |

This confirms the real browser wallet connection, permit review flow and wallet-extension approval for **permit creation and revocation** with the one-wallet sample agent path. It does not prove the two-wallet reservation and checkout path. Use the steps below with a distinct agent wallet to complete that remaining evidence.

## Evidence to capture

| Field | Tester entry |
|---|---|
| Date / tester | |
| Browser and version | |
| Wallet extensions / profiles used | |
| Customer wallet address | |
| Agent wallet address | |
| Network shown by both wallets | |
| Permit ID | |
| Permit creation digest | |
| Reservation number | |
| Reservation creation digest | |
| Purchase digest | |
| Receipt ID | |
| Final drop inventory (available / held / sold) | |
| Final merchant proceeds | |
| Cleanup digest (if expiry path tested) | |
| Errors or unexpected behaviour | |

## Main live journey: permit → hold → purchase → receipt

### 1. Open the public deployment

- Open **https://alloca-app.vercel.app/demo** and read the **Before you start** area. Confirm it links to the official Sui wallet guide and the official faucet and that the read-only proof path is visible.
- Open **https://alloca-app.vercel.app/store/0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225**.
- Expected: the Yeti Flurry Collection terms load without a wallet: price `0.001 SUI`, five-minute hold, one purchase per wallet and live availability from Sui Testnet.

### 2. Connect the customer wallet

- Click **Connect wallet** and choose the customer wallet extension. Approve the connection.
- Open the wallet button again and confirm the connected address is the customer address and the account supports Sui Testnet. Disconnect if the wrong account appears.
- Expected: the customer address is shown in the wallet dialog and the **Grant permit** button becomes available. If the account is not on Testnet, the page explains that a Testnet account is required.

### 3. Grant a permit for the agent address

- Click **Grant permit** in **Agent permissions**.
- Paste the **agent** wallet address (the exact address you will connect later). Do not use the sample agent button for the full live journey.
- Keep maximum price at or above `0.001 SUI`, expiry at `60` minutes (or enough time to finish the hold and purchase), and allowed uses at `1`.
- Click **Review permission**. Confirm the review shows: customer address, authorised agent address, the Yeti drop, maximum price, expiry, allowed uses and **Payment authority: None**. Confirm the warning says the agent can reserve but cannot purchase or spend the customer's SUI.
- Click **Back to edit** once, confirm the values are preserved, then click **Review permission** again.
- Click **Review and sign permit** and approve the transaction in the customer wallet extension. Rejecting the request in the wallet must leave the permit uncreated; retry and approve.
- Wait for the confirmation message. Record the **permit ID** from the confirmation or the **Agent permissions** list and record the **permit creation digest** from **Inspect transaction**. If the list is temporarily empty, click **Refresh**; the index can lag a few seconds.

### 4. Confirm the permit on chain

- Open **Inspect transaction** or `https://alloca-app.vercel.app/explorer?permit=<PERMIT_ID>`.
- Expected: an active permit with the correct customer, agent and drop, the selected price ceiling, expiry and `1` remaining use. The transaction is confirmed and emits `PermitCreated`. The agent still has no payment authority.

### 5. Connect the agent wallet and inspect the exact permit

- Disconnect the customer wallet (or switch to the agent browser profile) and connect the **agent** wallet.
- Open **https://alloca-app.vercel.app/gateway#agent-workbench**.
- Paste the permit ID from step 3 and click **Inspect permit**.
- Expected: the permit shows **Active**, the correct customer and authorised agent addresses, drop name, price ceiling and remaining uses. If the connected wallet is not the permit's agent, the workbench shows **Wrong wallet for this permit** and the sign button is disabled. If the permit is expired, exhausted or revoked, the workbench explains why it cannot place a new hold.

### 6. Check eligibility and sign the reservation

- Wait for the advisory check to show **Eligible to reserve**. If it shows a failure, record the stable error code and stop; do not assume a hold exists.
- Click **Review and sign reservation** and approve it in the **agent** wallet extension. This transaction is signed and gas-paid by the agent wallet; no SUI payment leaves the customer wallet.
- Wait for the success card: **Reservation confirmed on Testnet**, a hold number, recorded price and expiry. Record the **reservation number** and the **reservation creation digest** from **Inspect reservation transaction**.
- Expected on chain: `ReservationCreated` with the exact drop, permit, customer and agent. Inventory moves one unit from available to held. The permit's remaining uses become `0`. The customer's balance is unchanged apart from any earlier customer transaction gas.

### 7. Return to the customer wallet and review the hold

- Switch back to the **customer** wallet and open **https://alloca-app.vercel.app/store/0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225#your-reservation**.
- Expected: **Your reservation** shows the active hold, hold number, recorded price and deadline. A countdown such as `04:32 remaining` appears with the note that it is a browser estimate and the Sui on-chain clock decides validity.
- Click **Refresh status** and confirm the hold remains active and the countdown is consistent with the deadline.

### 8. Purchase before expiry

- Before the deadline, click **Review and pay 0.001 SUI** and approve the transaction in the **customer** wallet extension. If the hold expires first, checkout must be refused on chain; see the cleanup path below instead.
- Wait for the confirmation message. Record the **purchase digest** and the **receipt ID** from **Purchase receipts**.
- Expected: `PurchaseCompleted` is confirmed, the receipt is owned by the customer and links the drop, hold number, amount and purchase digest. Inventory shows one more sold unit and one fewer held unit. The merchant's withdrawable proceeds increase by the recorded price.

### 9. Verify the receipt in Protocol Explorer

- Open **Inspect receipt** from the drop page or `https://alloca-app.vercel.app/explorer?receipt=<RECEIPT_ID>`.
- Confirm the receipt amount, customer, drop and hold number. Open **View purchase transaction** and confirm the status, sender (customer), events and evidence source are shown.
- Optional: use the **Start here** shortcuts at the top of `/explorer` to inspect the recorded successful reservation, rejected duplicate, cleanup, purchase, receipt and package publication without a wallet.

## Separate expired-reservation cleanup path

Run this separately from the successful purchase above, on a drop whose hold expires before you pay (the Yeti drop has a five-minute hold; a fresh short-hold drop can also be created in Merchant Studio if you want a faster test).

1. With the **customer** wallet, grant a fresh permit to the **agent** address and sign it. Record the new permit ID.
2. With the **agent** wallet, inspect that permit in the Agent Workbench, check eligibility and sign the reservation. Record the reservation number and digest.
3. Do **not** purchase. Wait until the hold deadline passes. The countdown should reach zero, briefly show **Checking reservation status…**, then the panel should show **Expired · awaiting cleanup** once fresh chain state arrives. The purchase button must not be offered for an expired hold.
4. Confirm the unit is still counted as held until cleanup; expiry alone does not return inventory.
5. With the **customer** wallet, click **Clean up expired hold** and approve the transaction. Record the cleanup digest.
6. Expected: `ReservationExpired` is confirmed, available inventory increases by one, held decreases by one, and the permit's remaining uses stay `0` (cleanup does not restore the consumed permit use). The transaction is permissionless on chain, so another signer could submit the same cleanup; the UI exposes it to the connected customer when the hold is expired.
7. Optional: inspect the recorded cleanup shortcut in Explorer for the independent one-unit expiry drop.

## Error and edge cases to check

| Situation | Expected behaviour |
|---|---|
| Wallet is on mainnet or another network | Alloca warns that a Sui Testnet account is required; signing controls are unavailable. |
| Wrong wallet is connected to the Agent Workbench | The permit is readable, but the sign button is disabled and the wrong address is identified. |
| Wallet rejects a signature | The pending status shows the error or no confirmed evidence; no inventory, receipt or permit is invented. |
| Permit expired, revoked or exhausted | The Agent Workbench withholds signing and explains the status; a fresh customer permit is needed for a new hold. |
| Customer already has an active hold on the drop | Eligibility reports `ACTIVE_RESERVATION_EXISTS`; no second hold is created. |
| Drop paused, closed or sold out | Eligibility and preparation reject with the contract code (`DROP_INACTIVE`, `DROP_SOLD_OUT`, etc.); no hold is created. |
| Permit price ceiling is below the current drop price | Eligibility reports `PRICE_LIMIT_EXCEEDED`. |
| Hold deadline passes before checkout | The countdown refreshes to **Checking reservation status…**, then **Expired · awaiting cleanup**; purchase is not available and cleanup is the next action. |
| Index lags after permit creation | The confirmation shows the permit ID immediately; **Refresh** in Agent permissions loads the indexed row. |
| Old transaction on the public full node | Explorer may label evidence source as Sui GraphQL index when the full node has pruned the checkpoint; the digest and decoded events remain inspectable. |

## Sign-off

- [x] One-wallet real browser wallet connection, permit grant and permit revoke completed with a browser extension (recorded above).
- [ ] Main live two-wallet journey completed end to end with distinct customer and agent browser wallets (agent hold + customer purchase).
- [ ] Expired-reservation cleanup path completed separately.
- [ ] Evidence table filled with public IDs and digests only.
- [ ] Any errors recorded with the stable Alloca code and browser console details.

Record the result in [frontend QA](../design/frontend-qa.md) and the deployment notes once a human has completed the two-wallet run. Until then, the full interactive browser-wallet journey remains **partially verified**.
