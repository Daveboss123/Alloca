import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RpcError } from "@mysten/sui/grpc";
import { Transaction } from "@mysten/sui/transactions";
import { normalizeSuiAddress } from "@mysten/sui/utils";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { AllocaService } from "../src/lib/alloca/service.ts";
import type { BuildInput } from "../src/lib/alloca/service.ts";
import { checkOrigin, rateGuard, rest } from "../src/lib/alloca/http.ts";
import { mcp } from "../src/lib/alloca/mcp.ts";
import { ApiError, moveFailure } from "../src/lib/alloca/errors.ts";
import { address, parse, proposalInput, u64 } from "../src/lib/alloca/input.ts";
import { getConfig } from "../src/lib/alloca/config.ts";
import { dropLayout, eventLayouts, reservationLayout } from "../src/lib/alloca/layout.ts";
import { transactionFor } from "../src/lib/alloca/transactions.ts";
import { SuiReader, TESTNET_CHAIN_ID } from "../src/lib/alloca/reader.ts";
import { mcpWorkflowSnippet } from "../src/lib/site/snippets.ts";
import type { DropRecord, PermitRecord, ReservationRecord } from "../src/lib/alloca/layout.ts";
import type { EventEvidence, ProtocolConfig, ProtocolReader, TransactionEvidence } from "../src/lib/alloca/model.ts";

const addr = normalizeSuiAddress;
const D = addr("0xd"), P = addr("0xe"), M = addr("0x11"), C = addr("0x22"), A = addr("0x33"), X = addr("0x44");
const digest = "11111111111111111111111111111111";
const actor = { dropId: D, permitId: P, customer: C, agent: A };
const config: ProtocolConfig = { network: "testnet", packageId: addr("0x9"), registryId: addr("0x4"), grpcUrl: "https://example.invalid", graphqlUrl: null };
const table = (suffix: string, size: string) => ({ id: addr(suffix), size });

function fixture() {
  const drop: DropRecord = { id: D, merchant: M, payout: M, name: "Yeti Flurry Collection", description: "Fixture", imageUri: "", priceMist: "10", supply: "2", held: "0", sold: "0", holdMs: "50", customerCap: "1", state: 1, proceedsMist: "0", activeHolds: table("0x123", "0"), reservations: table("0x124", "1"), purchases: table("0x125", "0") };
  const permit: PermitRecord = { id: P, customer: C, agent: A, dropId: D, expiresAtMs: "1000", maxPriceMist: "10", usageLimit: "1", used: "0", revoked: false };
  const row: ReservationRecord = { reservationNumber: "1", customer: C, agent: A, dropId: D, permitId: P, createdAtMs: "50", expiresAtMs: "150", priceMist: "9", state: 0, settledAtMs: null, receiptId: null };
  const event: EventEvidence = { name: "ReservationCreated", data: { ...actor, reservationNumber: "1", priceMist: "9", createdAtMs: "50", expiresAtMs: "150" }, sender: A, digest, timestamp: null, eventIndex: "0", explorerUrl: null };
  const transaction: TransactionEvidence = { digest, status: "confirmed", sender: A, checkpoint: "10", error: null, events: [event], explorerUrl: null };
  const state = { now: "100", active: null as string | null, count: "0" };
  const builds: BuildInput[] = [];
  const reader: ProtocolReader = {
    registry: async () => ({ id: config.registryId, count: "3", tableId: addr("0x5") }),
    clock: async () => state.now,
    drops: async (_id, numbers) => numbers.map((n) => ({ ...drop, state: n === "3" ? 0 : 1 })),
    drop: async (id) => { if (id !== D) throw new ApiError("DROP_NOT_FOUND", 404, "Missing drop."); return drop; },
    permit: async () => permit,
    reservation: async () => row,
    reservations: async () => [row],
    activeNumber: async () => state.active,
    purchaseCount: async () => state.count,
    receipt: async (id) => ({ id, dropId: D, reservationNumber: "1", amountMist: "9", merchant: M, customer: C, purchasedAtMs: "101", purchaseDigest: digest }),
    receipts: async () => ({ items: [], nextCursor: null }),
    transaction: async () => transaction,
    events: async () => ({ items: [event], nextCursor: null, indexCheckpoint: "9", indexTimestamp: "2026-01-01T00:00:00Z" }),
    rejections: async () => ({ items: [], nextCursor: null, indexCheckpoint: "9", indexTimestamp: "2026-01-01T00:00:00Z" }),
  };
  const svc = new AllocaService(config, reader, async (input) => { builds.push(input); return "ZmFrZQ=="; });
  const http = async (path: string, options?: RequestInit) => {
    const request = new Request(`http://127.0.0.1:3000/api/v1/${path}`, options);
    return rest(request, new URL(request.url).pathname.split("/").slice(3), () => svc, () => {});
  };
  return { svc, http, drop, permit, row, state, builds, transaction };
}

function json(input: unknown): RequestInit {
  return { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) };
}

test("runtime schemas reject JS numbers, overflowing u64, tampered or unknown actions", () => {
  assert.equal(parse(address, "0xD"), D);
  assert.equal(parse(address, D), D);
  assert.equal(parse(u64, "18446744073709551615"), "18446744073709551615");
  for (const bad of ["18446744073709551616", "-1", "1e3", "00", 9007199254740999, "not a number"]) assert.throws(() => parse(u64, bad), { code: "INVALID_INPUT" });
  assert.throws(() => parse(proposalInput, { action: "reserve", ...actor, privateKey: "not accepted" }), { code: "INVALID_INPUT" });
  assert.throws(() => parse(proposalInput, { action: "purchase", dropId: D, signer: C, reservationNumber: "1", lockedPriceMist: "1" }), { code: "INVALID_INPUT" });
  assert.throws(() => getConfig({ ALLOCA_PACKAGE_ID: D, ALLOCA_REGISTRY_ID: P, SUI_NETWORK: "mainnet" }), { code: "BACKEND_NOT_CONFIGURED" });
  assert.throws(() => getConfig({ ALLOCA_PACKAGE_ID: D, ALLOCA_REGISTRY_ID: P, SUI_NETWORK: "localnet", SUI_GRPC_URL: "https://fullnode.mainnet.sui.io" }), { code: "BACKEND_NOT_CONFIGURED" });
});

test("Move layouts use lossless prices and nullable terminal fields", () => {
  const { drop, row } = fixture();
  const large = { ...drop, supply: "18446744073709551615" };
  assert.deepEqual(dropLayout.parse(dropLayout.serialize(large).toBytes()), large);
  assert.deepEqual(reservationLayout.parse(reservationLayout.serialize(row).toBytes()), row);
  const ev = { ...actor, reservationNumber: "1", priceMist: "9", createdAtMs: "50", expiresAtMs: "150" };
  assert.deepEqual(eventLayouts.ReservationCreated.parse(eventLayouts.ReservationCreated.serialize(ev).toBytes()), ev);
});

test("every Move rule abort has the same stable TypeScript API name", () => {
  const text = readFileSync(new URL("../contracts/alloca/sources/protocol.move", import.meta.url), "utf8");
  const codes = [...text.matchAll(/const E_([A-Z_]+): u64 = (\d+);/g)];
  assert.equal(codes.length, 26);
  for (const [, name, code] of codes) assert.equal(moveFailure(code)?.code, name);
  assert.equal(moveFailure(0), null);
});

test("registry filters are paged over chain data, without stopping on an empty matching page", async () => {
  const { http } = fixture();
  const first = (await (await http("drops?limit=1")).json()).data;
  assert.deepEqual(first.items, []);
  assert.equal(first.nextCursor, "3");
  const second = (await (await http("drops?limit=1&before=3")).json()).data;
  assert.equal(second.items[0].available, "2");
  assert.equal(second.source, "sui_full_node");
  assert.equal(second.nextCursor, "2");
  const response = await http("events");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).data.source, "sui_graphql_index");
});

test("indexed failure pages scope to the exact reserve drop input without combining filters", async (t) => {
  const reader = new SuiReader({ ...config, graphqlUrl: "https://example.invalid/graphql" });
  t.mock.method(reader, "assertNetwork", async () => TESTNET_CHAIN_ID);
  const ptb = async (...drops: string[]) => {
    const tx = new Transaction();
    tx.setSender(A);
    tx.setGasPrice(1000);
    tx.setGasBudget(30_000_000);
    tx.setGasPayment([{ objectId: M, version: 1, digest }]);
    const permit = tx.sharedObjectRef({ objectId: P, initialSharedVersion: 1, mutable: true });
    for (const dropId of drops) {
      const drop = tx.sharedObjectRef({ objectId: dropId, initialSharedVersion: 1, mutable: true });
      tx.moveCall({ target: `${config.packageId}::protocol::reserve`, arguments: [drop, permit, tx.pure.address(C), tx.object.clock()] });
    }
    return Buffer.from(await tx.build()).toString("base64");
  };
  const effects = { status: "FAILURE", timestamp: null, executionError: { abortCode: "13", function: { name: "reserve" }, module: { name: "protocol", package: { address: config.packageId } } } };
  const row = async (name: string, ...drops: string[]) => ({ digest: name, sender: { address: A }, effects, transactionBcs: await ptb(...drops) });
  const rows = await Promise.all([row("single", D), row("other", X), row("mixed", D, X)]);
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    const request = JSON.parse(String(init.body));
    assert.deepEqual(request.variables.filter, { function: `${config.packageId}::protocol::reserve` });
    assert.equal(request.variables.withDropInput, true);
    return Response.json({ data: { chainIdentifier: TESTNET_CHAIN_ID, checkpoint: { sequenceNumber: 9, timestamp: "2026-01-01T00:00:00Z" }, transactions: { pageInfo: { startCursor: "next-page", hasPreviousPage: true }, nodes: rows } } });
  });
  const page = await reader.rejections({ dropId: D });
  assert.equal(page.nextCursor, "next-page");
  assert.deepEqual(page.items.map(({ digest, cause, error }) => ({ digest, cause, code: error?.code })), [
    { digest: "mixed", cause: "transaction_failed", code: "TRANSACTION_FAILED" },
    { digest: "single", cause: "alloca_reserve_abort", code: "ACTIVE_RESERVATION_EXISTS" },
  ]);
});

test("REST validates duplicate queries, origins and oversized or unsupported bodies", async () => {
  const { http } = fixture();
  assert.equal((await http("drops?limit=1&limit=2")).status, 400);
  assert.equal((await http("drops/not-an-id")).status, 400);
  assert.equal((await http(`drops/${X}`)).status, 404);
  assert.equal((await http("drops", { headers: { origin: "https://unexpected.invalid" } })).status, 403);
  assert.equal((await http("reservations/prepare", { method: "POST", body: "{}" })).status, 415);
  assert.equal((await http("reservations/prepare", json({ large: "x".repeat(17000) }))).status, 413);
  const wrongMethod = await http("reservations/prepare");
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.get("allow"), "POST");
});

test("eligibility and prepare enforce matching scopes, Clock boundaries and no restored uses", async () => {
  const { svc, permit, state, builds } = fixture();
  assert.equal((await svc.eligibility(actor)).eligible, true);
  assert.equal((await svc.eligibility({ ...actor, agent: X })).error?.code, "PERMIT_AGENT_MISMATCH");
  assert.equal((await svc.eligibility({ ...actor, customer: X })).error?.code, "PERMIT_CUSTOMER_MISMATCH");
  permit.maxPriceMist = "9";
  assert.equal((await svc.eligibility(actor)).error?.code, "PRICE_LIMIT_EXCEEDED");
  permit.maxPriceMist = "10";
  state.active = "1";
  assert.equal((await svc.eligibility(actor)).error?.code, "ACTIVE_RESERVATION_EXISTS");
  state.now = "150";
  assert.equal((await svc.eligibility(actor)).error?.code, "EXPIRY_CLEANUP_REQUIRED");
  state.active = null;
  state.count = "1";
  assert.equal((await svc.eligibility(actor)).error?.code, "CUSTOMER_CLAIM_LIMIT_REACHED");
  state.count = "0";
  permit.used = "1";
  await assert.rejects(svc.prepare({ action: "reserve", ...actor }), { code: "PERMIT_USAGE_EXHAUSTED" });
  assert.deepEqual(builds, []);
  permit.used = "0";
  const proposal = await svc.prepare({ action: "reserve", ...actor });
  assert.equal(proposal.status, "signature_required");
  assert.equal(proposal.expectedSigner, A);
  assert.equal(builds.length, 1);
});

test("purchase proposes the stored exact price and cannot use agent identity", async () => {
  const { svc, builds, state } = fixture();
  await assert.rejects(svc.prepare({ action: "purchase", dropId: D, signer: A, reservationNumber: "1" }), { code: "NOT_CUSTOMER" });
  assert.equal((await svc.prepare({ action: "purchase", dropId: D, signer: C, reservationNumber: "1" })).lockedPriceMist, "9");
  assert.equal(builds[0].action, "purchase");
  state.now = "150";
  await assert.rejects(svc.prepare({ action: "purchase", dropId: D, signer: C, reservationNumber: "1" }), { code: "RESERVATION_EXPIRED" });
  const cleanup = await svc.prepare({ action: "release_expired", dropId: D, customer: C, signer: X, reservationNumber: "1" });
  assert.equal(cleanup.expectedSigner, X);
  assert.equal((await svc.reservation(D, "1")).reservation.state, "expired_pending_cleanup");
});

test("transaction verification rejects unrelated success and distinguishes on-chain failure", async () => {
  const { svc, transaction } = fixture();
  assert.equal((await svc.verifyReservation(digest, actor)).status, "confirmed");
  await assert.rejects(svc.verifyReservation(digest, { ...actor, permitId: X }), { code: "TRANSACTION_EVIDENCE_MISMATCH" });
  transaction.sender = X;
  await assert.rejects(svc.verifyReservation(digest, actor), { code: "TRANSACTION_EVIDENCE_MISMATCH" });
  transaction.status = "failed";
  transaction.error = { code: "PERMIT_AGENT_MISMATCH", message: "Fixture" };
  const failed = await svc.verifyReservation(digest, actor);
  assert.equal(failed.status, "failed");
  assert.equal(failed.reservationMatched, false);
});

test("receipt includes the purchase digest and matching explorer link", async () => {
  const { svc } = fixture();
  const { receipt } = await svc.receipt(X);
  assert.equal(receipt.purchaseDigest, digest);
  assert.equal(receipt.purchaseTransactionUrl, `https://suiscan.xyz/testnet/tx/${digest}`);
});

test("reservation transaction kind has one exact Move call, no payment or transfer", () => {
  const data = transactionFor(config, { action: "reserve", ...actor }).getData();
  assert.equal(data.sender, A);
  assert.equal(data.commands.length, 1);
  const move = data.commands[0].MoveCall;
  assert.equal(move?.package, config.packageId);
  assert.equal(move?.function, "reserve");
  assert.deepEqual(data.inputs.slice(0, 2).map((input) => input.UnresolvedObject?.objectId), [D, P]);
});

test("default limiter ignores untrusted header and resets; nonlocal browser origins require configured allowlist", () => {
  let now = 0;
  const guard = rateGuard({ ALLOCA_REQUESTS_PER_MINUTE: "2" }, () => now);
  guard(new Request("https://example.invalid", { headers: { "x-forwarded-for": "1.2.3.4" } }));
  guard(new Request("https://example.invalid", { headers: { "x-forwarded-for": "2.3.4.5" } }));
  assert.throws(() => guard(new Request("https://example.invalid")), { code: "RATE_LIMITED" });
  now += 60000;
  guard(new Request("https://example.invalid"));
  const req = new Request("https://example.invalid", { headers: { origin: "https://example.invalid" } });
  assert.throws(() => checkOrigin(req, {}), { code: "ORIGIN_FORBIDDEN" });
  checkOrigin(req, { ALLOCA_ALLOWED_ORIGINS: "https://example.invalid" });
});

test("loopback browser origins accept Next host normalisation without allowing a different port or site", () => {
  const local = (origin: string) => new Request("http://localhost:3000/api/v1/reservations/verify", { headers: { origin } });
  checkOrigin(local("http://127.0.0.1:3000"), {});
  for (const origin of ["http://127.0.0.1:3001", "https://localhost:3000", "http://localhost.example:3000", "http://127.0.0.1:3000/path", "null"]) {
    assert.throws(() => checkOrigin(local(origin), {}), { code: "ORIGIN_FORBIDDEN" });
  }
});

test("a pruned full-node transaction falls back to the Sui index with the same evidence shape", async () => {
  const packageId = addr("0x5a33759870d94b6302aedf61d8315ca963cfed672feec3fc37571cf5925392ee");
  const reader = new SuiReader({ network: "testnet", packageId, registryId: addr("0x4"), grpcUrl: "https://example.invalid", graphqlUrl: "https://graphql.example.invalid/graphql" });
  const client = reader.client as unknown as { getChainIdentifier: () => Promise<{ chainIdentifier: string }>; getTransaction: () => Promise<never> };
  const originalFetch = globalThis.fetch;
  const originalChain = client.getChainIdentifier;
  const originalTransaction = client.getTransaction;
  const digest = "DXCUbp4ufTyfZFFzA2vs6NfpFvDGBMryfksXtc9bbB3Z";
  client.getChainIdentifier = async () => ({ chainIdentifier: TESTNET_CHAIN_ID });
  client.getTransaction = async () => { throw new RpcError("requested data below earliest available", "OUT_OF_RANGE"); };
  globalThis.fetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as { query: string; variables: { digest: string } };
    assert.match(body.query, /TransactionEvidence/);
    assert.equal(body.variables.digest, digest);
    return Response.json({ data: {
      chainIdentifier: TESTNET_CHAIN_ID,
      transaction: {
        digest, sender: { address: A },
        effects: {
          status: "SUCCESS", checkpoint: { sequenceNumber: 416793460, timestamp: "2026-12-11T19:41:57.317Z" }, executionError: null,
          events: { nodes: [{
            contents: { bcs: "7qdz9BfHaSIbC20k2YXkzByFebnd0FAngEsIPOVQwiUBAAAAAAAAAFgho7KPv9SOWrSTTuT9lkiiREx5vqAczyBUribPscJpjgvthOeRZm3ULvRUryfLj5KJXBo1j7wYf5SHG2pt5QkUsP8yYqbkkmQXnHPCRAWxKLJo5dEYI65Wyd9HwhLoVcVkoGaiAQAApfikZqIBAABAQg8AAAAAAA==", type: { repr: `${packageId}::protocol::ReservationCreated` } },
            sender: { address: A }, sequenceNumber: 0, timestamp: "2026-12-11T19:41:57.317Z",
          }] },
        },
      },
    } });
  };
  try {
    const tx = await reader.transaction(digest);
    assert.equal(tx.status, "confirmed");
    assert.equal(tx.sender, A);
    assert.equal(tx.checkpoint, "416793460");
    assert.equal(tx.events.length, 1);
    assert.equal(tx.events[0]?.name, "ReservationCreated");
    assert.equal(tx.events[0]?.data.reservationNumber, "1");
    assert.equal(tx.events[0]?.digest, digest);
    assert.equal(tx.source, "sui_graphql_index");
    assert.equal(tx.explorerUrl, `https://suiscan.xyz/testnet/tx/${digest}`);
  } finally {
    globalThis.fetch = originalFetch;
    client.getChainIdentifier = originalChain;
    client.getTransaction = originalTransaction;
  }
});

test("real MCP SDK client initializes, lists nine tools, reads and produces unsigned proposal", async () => {
  const { svc, builds } = fixture();
  const transport = new StreamableHTTPClientTransport(new URL("http://127.0.0.1:3000/api/mcp"), {
    fetch: (input, init) => mcp(new Request(input, init), () => svc, () => {}),
  });
  const client = new Client({ name: "alloca-test", version: "1.0.0" });
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.equal(tools.length, 9);
    const workflow = [0, 1, 2, 3].map((tab) => mcpWorkflowSnippet(tab, "https://alloca.example")).join("\n");
    const realNames = new Set(tools.map((tool) => tool.name));
    const calledNames = new Set([...workflow.matchAll(/call\("([a-z_]+)"/g)].map((match) => match[1]));
    assert.ok(calledNames.size >= 8, "The MCP workflow should call the real read, prepare and verify tools.");
    for (const name of calledNames) assert.ok(realNames.has(name), `Unknown MCP tool in workflow example: ${name}`);
    for (const name of realNames) assert.match(workflow, new RegExp(`\\b${name}\\b`), `Workflow example should mention ${name}`);
    assert.match(workflow, /expectedSigner/);
    assert.match(workflow, /reservationRequest/);
    assert.match(workflow, /never signs/);
    const permit = await client.callTool({ name: "inspect_agent_permit", arguments: { permitId: P } });
    assert.notEqual(permit.isError, true, JSON.stringify(permit));
    assert.equal((permit.structuredContent as { ok: boolean }).ok, true);
    const denied = await client.callTool({ name: "reserve_drop_item", arguments: { ...actor, agent: X } });
    assert.equal(denied.isError, true);
    assert.equal((denied.structuredContent as { error: { code: string } }).error.code, "PERMIT_AGENT_MISMATCH");
    const result = await client.callTool({ name: "reserve_drop_item", arguments: actor });
    assert.equal((result.structuredContent as { data: { status: string } }).data.status, "signature_required");
    assert.equal(builds.length, 1);
  } finally { await client.close(); }
});
