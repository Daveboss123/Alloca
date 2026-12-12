import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { FaucetError, getFaucetHost, requestSuiFromFaucetV2, requestSuiFromFaucetV3 } from "@mysten/sui/faucet";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";
import { normalizeStructTag, normalizeSuiAddress } from "@mysten/sui/utils";
import { getConfig } from "../src/lib/alloca/config.ts";
import { rest } from "../src/lib/alloca/http.ts";
import { mcp } from "../src/lib/alloca/mcp.ts";
import type { EventData } from "../src/lib/alloca/layout.ts";
import type { TransactionEvidence } from "../src/lib/alloca/model.ts";
import { SuiReader } from "../src/lib/alloca/reader.ts";
import { AllocaService } from "../src/lib/alloca/service.ts";
import { buildKind } from "../src/lib/alloca/transactions.ts";

type Proposal = { network: string; status: string; expectedSigner: string; transactionKind: string };
type Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };
type Drop = { held: string; sold: string; supply: string; available: string; proceedsMist: string; state: string };
const price = "1000000";
const testGasBudget = 30_000_000n;
const actorFunding = 80_000_000n;
let phase = "check configuration";

function unwrap<T>(value: Envelope<T>): T {
  if (!value.ok) throw new Error(`${value.error.code}: ${value.error.message}`);
  return value.data;
}

function event<N extends keyof EventData>(tx: TransactionEvidence, name: N): EventData[N] {
  const e = tx.events.find((e) => e.name === name);
  assert.equal(tx.status, "confirmed");
  assert.ok(e, `Missing ${name} in ${tx.digest}`);
  return e.data as EventData[N];
}

async function main() {
  assert.equal(process.env.ALLOCA_ALLOW_TEST_TRANSACTIONS, "1", "Set ALLOCA_ALLOW_TEST_TRANSACTIONS=1 to submit Testnet/localnet transactions using disposable wallets.");
  const artifactPath = process.env.ALLOCA_MOVE_ARTIFACT;
  const endpoint = process.env.ALLOCA_API_URL;
  if (artifactPath && endpoint) throw new Error("An existing HTTP host needs an existing publication; unset ALLOCA_MOVE_ARTIFACT.");
  let config = getConfig(artifactPath ? { ...process.env, ALLOCA_PACKAGE_ID: "0x1", ALLOCA_REGISTRY_ID: "0x2" } : process.env);
  const bootstrap = new SuiReader(config);
  phase = "connect to the full node";
  await bootstrap.assertNetwork();
  const client = bootstrap.client;
  // In-memory signers are owned by this independent test client, never by the server. No keys in env or output.
  const [merchant, customer, agent, secondAgent, otherCustomer, payout] = Array.from({ length: 6 }, () => new Ed25519Keypair());
  const fundedActors = [customer, agent, secondAgent, otherCustomer];
  const fundAddress = merchant.toSuiAddress();
  let publishTx: Transaction | null = null;
  if (artifactPath) {
    phase = "read the compiled package";
    const { modules, dependencies } = JSON.parse(await readFile(artifactPath, "utf8")) as { modules: string[]; dependencies: string[] };
    assert.ok(Array.isArray(modules) && modules.length && Array.isArray(dependencies), "Expected Move CLI bytecode JSON.");
    publishTx = new Transaction();
    publishTx.setSender(fundAddress);
    const [upgradeCap] = publishTx.publish({ modules, dependencies });
    publishTx.transferObjects([upgradeCap], fundAddress);
  }

  if (config.network === "testnet") {
    let requiredMist = BigInt(fundedActors.length) * actorFunding + 3n * testGasBudget;
    if (publishTx) {
      phase = "estimate Testnet publication gas without submitting";
      const estimate = await client.simulateTransaction({ transaction: publishTx, include: { effects: true }, doGasSelection: false });
      assert.ok(estimate.Transaction, estimate.FailedTransaction?.status.error?.message);
      const { computationCost, storageCost } = estimate.Transaction.effects.gasUsed;
      const budget = BigInt(computationCost) + BigInt(storageCost) + 5_000_000n;
      publishTx.setGasBudget(budget);
      requiredMist += budget;
    }
    console.log(JSON.stringify({ stage: "testnet_funding_plan", recipient: fundAddress, requiredMist: String(requiredMist) }));
    const readBalance = async () => BigInt((await client.getBalance({ owner: fundAddress })).balance.balance);
    let available = await readBalance();
    // A second grant is a planned top-up of the same signer, not a retry of an uncertain payout.
    // Honour any faucet limit/error. Do not rotate the address or submit another request after a timeout.
    for (let grantNumber = 1; grantNumber <= 2 && available < requiredMist; grantNumber++) {
      phase = grantNumber === 1 ? "request faucet funds" : "request the remaining funds for the same signer";
      console.log(JSON.stringify({ stage: "requesting_faucet", network: config.network, recipient: fundAddress, grantNumber, availableMist: String(available) }));
      const grant = await requestSuiFromFaucetV3({ host: getFaucetHost("testnet"), recipient: fundAddress, timeout: 360_000 });
      phase = "confirm faucet funding";
      console.log(JSON.stringify({ stage: "faucet_grant", digest: grant.digest, amountMist: grant.amountMist, grantNumber }));
      const grantTx = await client.waitForTransaction({ digest: grant.digest });
      assert.ok(grantTx.Transaction, "The faucet payout did not confirm successfully.");
      available = await readBalance();
    }
    assert.ok(available >= requiredMist, `Confirmed disposable balance (${available} MIST) is below the smoke-test budget (${requiredMist} MIST). No package was submitted.`);
  } else {
    phase = "request Localnet faucet funds";
    console.log(JSON.stringify({ stage: "requesting_faucet", network: config.network, recipient: fundAddress }));
    await requestSuiFromFaucetV2({ host: getFaucetHost("localnet"), recipient: fundAddress });
  }

  const verified = async (transaction: Transaction, signer: Ed25519Keypair) => {
    const answer = await client.signAndExecuteTransaction({ transaction, signer, include: { effects: true, objectTypes: true, events: true } });
    return client.waitForTransaction({ result: answer, include: { effects: true, objectTypes: true, events: true } });
  };

  // The normal SDK resolver simulates a transaction and may stop before submission.
  // To verify *committed* rejection and rollback, use a disposable signer's already
  // funded SUI coin and build fully resolved bytes for these isolated test cases.
  const verifyExecutedTest = async (tx: Transaction, signer: Ed25519Keypair) => {
    const owner = signer.toSuiAddress();
    const [{ referenceGasPrice }, { objects }] = await Promise.all([client.getReferenceGasPrice(), client.listCoins({ owner })]);
    const coin = objects.find(({ balance }) => BigInt(balance) > testGasBudget);
    assert.ok(coin, "The disposable signer does not have a sufficient coin object for the committed failure test.");
    tx.setSender(owner);
    tx.setGasPrice(referenceGasPrice);
    tx.setGasBudget(testGasBudget);
    tx.setGasPayment([{ objectId: coin.objectId, version: coin.version, digest: coin.digest }]);
    const bytes = await tx.build();
    const { signature } = await signer.signTransaction(bytes);
    const result = await client.executeTransaction({ transaction: bytes, signatures: [signature] });
    return client.waitForTransaction({ result, include: { effects: true, events: true } });
  };
  let publication: string | null = null;
  if (publishTx) {
    phase = "publish the compiled package";
    const submitted = await client.signAndExecuteTransaction({ transaction: publishTx, signer: merchant });
    const submittedDigest = (submitted.Transaction ?? submitted.FailedTransaction).digest;
    console.log(JSON.stringify({ stage: "publication_submitted", network: config.network, digest: submittedDigest }));
    phase = "confirm the package and registry";
    const result = await client.waitForTransaction({ digest: submittedDigest, include: { effects: true, objectTypes: true, events: true } });
    assert.ok(result.Transaction, result.FailedTransaction?.status.error?.message);
    const published = result.Transaction.effects.changedObjects.find((change) => change.outputState === "PackageWrite");
    assert.ok(published, "Could not find the published package.");
    const packageId = normalizeSuiAddress(published.objectId);
    const registry = Object.entries(result.Transaction.objectTypes).find(([, type]) => type !== "package" && normalizeStructTag(type) === `${packageId}::protocol::Registry`);
    assert.ok(registry, "Could not find the shared registry created by init.");
    config = { ...config, packageId, registryId: normalizeSuiAddress(registry[0]) };
    publication = result.Transaction.digest;
    console.log(JSON.stringify({ stage: "published_disposable_verification_package", network: config.network, packageId, registryId: config.registryId, publication }));
  }

  phase = "fund the other disposable signers";
  const funding = new Transaction();
  for (const user of fundedActors) funding.transferObjects([funding.coin({ balance: actorFunding })], user.toSuiAddress());
  const funded = await verified(funding, merchant);
  assert.ok(funded.Transaction, funded.FailedTransaction?.status.error?.message);

  phase = "verify API readiness and connect MCP";
  const reader = new SuiReader(config);
  await reader.assertNetwork();
  const service = new AllocaService(config, reader, (input) => buildKind(client, config, input));
  const base = new URL(endpoint ?? "http://127.0.0.1:3000");
  const api = async <T>(path: string, input?: unknown): Promise<T> => {
    const url = new URL(`/api/v1/${path}`, base);
    const request = new Request(url, input === undefined ? undefined : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
    const response = endpoint ? await fetch(request, { signal: AbortSignal.timeout(20_000) }) : await rest(request, url.pathname.split("/").slice(3), () => service, () => {});
    return unwrap(await response.json() as Envelope<T>);
  };

  const prep = (body: unknown) => api<Proposal>("transactions/prepare", body);
  const evidence = (digest: string) => api<{ transaction: TransactionEvidence }>(`transactions/${digest}`).then((result) => result.transaction);
  const readDrop = (dropId: string) => api<{ drop: Drop }>(`drops/${dropId}`).then(({ drop }) => drop);
  const send = async (proposal: Proposal, signer: Ed25519Keypair, verifyExecution = false) => {
    assert.equal(proposal.status, "signature_required");
    assert.equal(proposal.network, config.network);
    assert.equal(proposal.expectedSigner, signer.toSuiAddress());
    const tx = Transaction.fromKind(proposal.transactionKind);
    tx.setSender(signer.toSuiAddress());
    tx.setGasBudget(testGasBudget);
    const result = verifyExecution ? await verifyExecutedTest(tx, signer) : await verified(tx, signer);
    return evidence((result.Transaction ?? result.FailedTransaction).digest);
  };

  const merchantAddress = merchant.toSuiAddress();
  const buyer = customer.toSuiAddress();
  const agentAddress = agent.toSuiAddress();
  const other = otherCustomer.toSuiAddress();
  const ready = await api<{ packageId: string; registryId: string }>("protocol");
  assert.equal(ready.packageId, config.packageId);
  assert.equal(ready.registryId, config.registryId);

  const mcpClient = new Client({ name: "alloca-live-verifier", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(new URL("/api/mcp", base), endpoint ? undefined : {
    fetch: (input, init) => mcp(new Request(input, init), () => service, () => {}),
  });
  await mcpClient.connect(transport);
  try {
    assert.equal((await mcpClient.listTools()).tools.length, 9);
    const tool = async <T>(name: string, args: Record<string, unknown>) => unwrap((await mcpClient.callTool({ name, arguments: args })).structuredContent as Envelope<T>);
    const createDrop = async (name: string, supply: string, holdMs: string) => {
      const creation = await send(await prep({ action: "create_drop", signer: merchantAddress, payout: payout.toSuiAddress(), name, description: "Fictional CLAY verification inventory", imageUri: "", priceMist: price, supply, customerCap: "1", holdMs }), merchant);
      const { dropId } = event(creation, "DropCreated");
      const activated = await send(await prep({ action: "activate_drop", signer: merchantAddress, dropId }), merchant);
      event(activated, "DropStateChanged");
      return { dropId, creation: creation.digest, activated: activated.digest };
    };
    const permit = async (dropId: string, owner: Ed25519Keypair, delegate: Ed25519Keypair) => {
      const customer = owner.toSuiAddress();
      const agent = delegate.toSuiAddress();
      const expiresAtMs = String(BigInt(await reader.clock()) + 1_200_000n);
      const permitTx = await send(await prep({ action: "create_permit", signer: customer, agent, dropId, expiresAtMs, maxPriceMist: price, usageLimit: "1" }), owner);
      return { dropId, customer, agent, permitId: event(permitTx, "PermitCreated").permitId, creation: permitTx.digest };
    };
    phase = "create the main drop and permits";
    const demo = await createDrop("Yeti Flurry Collection", "12", "300000");
    const scope = await permit(demo.dropId, customer, agent);
    const second = await permit(demo.dropId, customer, secondAgent);
    const args = ({ creation: _ignored, ...args }: typeof scope) => args;
    assert.ok((await tool<{ items: { id: string }[] }>("list_drops", {})).items.some((drop) => drop.id === demo.dropId));
    assert.equal((await tool<{ permit: { agent: string } }>("inspect_agent_permit", { permitId: scope.permitId })).permit.agent, agentAddress);
    phase = "verify the concurrent reservation and duplicate rejection";
    const [firstProposal, secondProposal] = await Promise.all([tool<Proposal>("reserve_drop_item", args(scope)), tool<Proposal>("reserve_drop_item", args(second))]);
    const heads = await Promise.all([send(firstProposal, agent, true), send(secondProposal, secondAgent, true)]);
    const success = heads.find((tx) => tx.status === "confirmed");
    const duplicate = heads.find((tx) => tx.status === "failed");
    assert.ok(success && duplicate, "Exactly one hold per customer must survive two simultaneous signers.");
    assert.equal(duplicate.error?.code, "ACTIVE_RESERVATION_EXISTS");
    const winningArgs = success.sender === agentAddress ? args(scope) : args(second);
    const r = event(success, "ReservationCreated");
    const verifiedHold = await tool<{ status: string }>("get_transaction_details", { digest: success.digest, reservationRequest: winningArgs });
    assert.equal(verifiedHold.status, "confirmed");

    phase = "verify insufficient payment leaves state unchanged";
    const before = await readDrop(demo.dropId);
    assert.equal(before.held, "1");
    const { object: dropObject } = await client.getObject({ objectId: demo.dropId });
    assert.ok(dropObject.owner.$kind === "Shared", "The published drop must be shared.");
    const underpaid = new Transaction();
    const dropInput = underpaid.sharedObjectRef({ objectId: dropObject.objectId, initialSharedVersion: dropObject.owner.Shared.initialSharedVersion, mutable: true });
    const [subExactPayment] = underpaid.splitCoins(underpaid.gas, [underpaid.pure.u64(1)]);
    underpaid.moveCall({ target: `${config.packageId}::protocol::purchase`, arguments: [dropInput, underpaid.pure.u64(r.reservationNumber), subExactPayment, underpaid.object.clock()] });
    const failed = await verifyExecutedTest(underpaid, customer);
    assert.ok(failed.FailedTransaction);
    const failedPurchase = await evidence(failed.FailedTransaction.digest);
    assert.equal(failedPurchase.error?.code, "PAYMENT_INSUFFICIENT");
    assert.deepEqual(failedPurchase.events, []);
    assert.deepEqual(await readDrop(demo.dropId), before);
    assert.equal((await api<{ purchaseCount: string }>(`drops/${demo.dropId}/customers/${buyer}`)).purchaseCount, "0");

    phase = "verify the customer purchase, receipt and merchant withdrawal";
    const paid = await send(await prep({ action: "purchase", dropId: demo.dropId, reservationNumber: r.reservationNumber, signer: buyer }), customer);
    const { receiptId } = event(paid, "PurchaseCompleted");
    const { receipt } = await api<{ receipt: { amountMist: string; customer: string; purchaseDigest: string } }>(`receipts/${receiptId}`);
    assert.equal(receipt.amountMist, price);
    assert.equal(receipt.customer, buyer);
    assert.equal(receipt.purchaseDigest, paid.digest);
    assert.equal((await readDrop(demo.dropId)).proceedsMist, price);
    const withdrawal = await send(await prep({ action: "withdraw_proceeds", dropId: demo.dropId, signer: merchantAddress }), merchant);
    assert.equal(event(withdrawal, "ProceedsWithdrawn").payout, payout.toSuiAddress());
    assert.equal((await readDrop(demo.dropId)).proceedsMist, "0");

    phase = "verify the last-unit race and expiry cleanup";
    const expiry = await createDrop("Yeti Flurry Collection — expiry test (45s)", "1", "45000");
    const ending = await permit(expiry.dropId, otherCustomer, agent);
    const challenger = await permit(expiry.dropId, customer, secondAgent);
    const [expiryA, expiryB] = await Promise.all([tool<Proposal>("reserve_drop_item", args(ending)), tool<Proposal>("reserve_drop_item", args(challenger))]);
    const finalUnit = await Promise.all([send(expiryA, agent, true), send(expiryB, secondAgent, true)]);
    const expiryHold = finalUnit.find((tx) => tx.status === "confirmed");
    const soldOut = finalUnit.find((tx) => tx.status === "failed");
    assert.ok(expiryHold && soldOut, "Only one simultaneous request can get the final unit.");
    assert.equal(soldOut.error?.code, "DROP_SOLD_OUT");
    const item = event(expiryHold, "ReservationCreated");
    const deadline = Date.now() + 90_000;
    while (BigInt(await reader.clock()) < BigInt(item.expiresAtMs) && Date.now() < deadline) await delay(2400);
    const retained = await tool<{ reservation: { state: string } }>("get_reservation_status", { dropId: expiry.dropId, reservationNumber: item.reservationNumber });
    assert.equal(retained.reservation.state, "expired_pending_cleanup");
    assert.equal((await readDrop(expiry.dropId)).available, "0");
    const cleanupProposal = await tool<Proposal>("release_expired_reservation", { dropId: expiry.dropId, customer: item.customer, reservationNumber: item.reservationNumber, signer: secondAgent.toSuiAddress() });
    const cleanup = await send(cleanupProposal, secondAgent, true);
    event(cleanup, "ReservationExpired");
    const duplicateCleanup = await send(cleanupProposal, secondAgent, true);
    assert.equal(duplicateCleanup.error?.code, "RESERVATION_NOT_FOUND");
    assert.equal((await readDrop(expiry.dropId)).available, "1");
    assert.equal((await tool<{ permit: { remaining: string } }>("inspect_agent_permit", { permitId: item.permitId })).permit.remaining, "0");
    assert.ok([other, buyer].includes(item.customer));

    const chainEvidence = { network: config.network, packageId: config.packageId, registryId: config.registryId, publication, httpHost: endpoint ?? null, mcpConnected: true, demo, permitId: r.permitId, reservationNumber: r.reservationNumber, reserve: success.digest, duplicate: duplicate.digest, insufficientPayment: failedPurchase.digest, purchase: paid.digest, receiptId, withdrawal: withdrawal.digest, expiry, soldOut: soldOut.digest, expiryHold: expiryHold.digest, expiryReservationNumber: item.reservationNumber, cleanup: cleanup.digest, duplicateCleanup: duplicateCleanup.digest };
    let indexVerified = false;
    if (config.graphqlUrl) {
      console.log(JSON.stringify({ stage: "verified_chain_lifecycle", ...chainEvidence }));
      phase = "verify indexed purchase and rejection evidence";
      const page = await api<{ items: { digest: string }[] }>("events?type=PurchaseCompleted");
      assert.ok(page.items.some((row) => row.digest === paid.digest), "Purchase was not visible in the configured GraphQL index.");
      const failures = await api<{ items: { digest: string }[] }>(`rejections?dropId=${demo.dropId}`);
      assert.ok(failures.items.some((row) => row.digest === duplicate.digest), "The indexed reservation rejection was not visible yet.");
      indexVerified = true;
    }
    console.log(JSON.stringify({ ...chainEvidence, indexVerified }));
  } finally { await mcpClient.close(); }
}

main().catch((error: unknown) => {
  if (error instanceof FaucetError && error.digest) {
    console.error(JSON.stringify({ stage: "check_faucet_digest_before_retrying", digest: error.digest, status: error.status, code: error.code }));
  }
  const message = error instanceof Error ? error.message.replace(/https?:\/\/\S+/g, "[endpoint]") : "Unexpected error";
  console.error(`Live Alloca verification failed while trying to ${phase}: ${message}`);
  process.exitCode = 1;
});
