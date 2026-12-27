import { demo } from "./evidence.ts";

export const interfaces = ["TypeScript", "REST / cURL", "MCP"] as const;
export const mcpWorkflowTabs = ["Connect & discover", "Read & prepare", "Sign as agent", "Verify & errors"] as const;
export const mcpWorkflowEyebrows = ["CONNECT + DISCOVER", "READ + PREPARE", "SIGN AS AGENT", "VERIFY + ERRORS"] as const;

export function mcpWorkflowSnippet(tab: number, origin: string) {
  const base = origin || "http://127.0.0.1:3000";
  if (tab === 1) return `// Supply values the customer shared with the agent. The permit ID is issued in the Storefront.
const dropId = "0x…";          // from list_drops or the customer
const permitId = "0x…";        // customer-issued permit
const customer = "0x…";        // customer address
const agent = "0x…";           // the authorised agent wallet address

const drops = await call("list_drops", { state: "active", limit: 5 });
const details = await call("get_drop_details", { dropId });
const policy = await call("get_drop_policy", { dropId });
const { permit } = await call("inspect_agent_permit", { permitId });

if (permit.dropId !== dropId || permit.customer !== customer || permit.agent !== agent) {
  throw new Error("The permit does not match this customer, agent and drop.");
}

const request = { dropId, permitId, customer, agent };
const eligibility = await call("check_reservation_eligibility", request);
if (!eligibility.eligible) throw new Error(eligibility.error?.code ?? "NOT_ELIGIBLE");

// Preparation only: this returns an unsigned transaction kind and changes no inventory.
const proposal = await call("reserve_drop_item", request);
// proposal.status === "signature_required"
// proposal.expectedSigner === agent
// proposal.transactionKind is base64 BCS for Transaction.fromKind(...)`;
  if (tab === 2) return `// Run this in the authorised agent's own runtime. The MCP server never signs.
import { SuiGrpcClient } from "@mysten/sui/grpc";
import { Transaction } from "@mysten/sui/transactions";

const proposal = await call("reserve_drop_item", request);
if (proposal.status !== "signature_required" || proposal.expectedSigner !== agent) {
  throw new Error("Unexpected signer or proposal status");
}
const tx = Transaction.fromKind(proposal.transactionKind);
tx.setSender(agent);

// agentSigner is a Signer held by the agent runtime or wallet. Never send it to Alloca.
const sui = new SuiGrpcClient({
  network: "testnet",
  baseUrl: "https://fullnode.testnet.sui.io:443",
});
const result = await sui.signAndExecuteTransaction({ transaction: tx, signer: agentSigner });
const digest = (result.Transaction ?? result.FailedTransaction)?.digest;
if (!digest) throw new Error("The agent wallet returned no digest");

// A submitted digest is not success yet. Verify it in the next tab.`;
  if (tab === 3) return `// Replace digest with the value returned by your agent wallet submission.
const digest = "…";

const verified = await call("get_transaction_details", {
  digest,
  reservationRequest: request,
});

if (verified.status !== "confirmed" || verified.reservationMatched !== true) {
  throw new Error("Reservation was not confirmed for this exact request");
}
const reservationNumber = verified.reservation.reservationNumber;
const current = await call("get_reservation_status", { dropId, reservationNumber });
console.log({ digest, reservationNumber, state: current.reservation.state });

// Cleanup path: release_expired_reservation prepares an unsigned cleanup for an
// expired hold. Any signer may submit it; cleanup does not restore the permit use.
//
// Error handling: tool failures return isError with a stable Alloca code, for example
// PERMIT_AGENT_MISMATCH, PERMIT_EXPIRED, PERMIT_USAGE_EXHAUSTED,
// ACTIVE_RESERVATION_EXISTS, DROP_SOLD_OUT or TRANSACTION_EVIDENCE_MISMATCH.
//
// Boundaries:
// - check_reservation_eligibility is advisory and reserves nothing.
// - reserve_drop_item prepares an unsigned transaction; preparation is not a hold.
// - Only the authorised agent signs the reservation with its own wallet.
// - Only the customer can sign checkout. The agent cannot spend customer SUI.`;
  return `import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Alloca MCP server: stateless Streamable HTTP. No API key or server signer.
const client = new Client({ name: "my-alloca-agent", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(new URL("${base}/api/mcp")));

const { tools } = await client.listTools();
console.log(tools.map((tool) => tool.name));
// list_drops, get_drop_details, get_drop_policy, inspect_agent_permit,
// check_reservation_eligibility, reserve_drop_item, get_reservation_status,
// release_expired_reservation, get_transaction_details

async function call(name, args) {
  const reply = await client.callTool({ name, arguments: args });
  const envelope = reply.structuredContent;
  if (reply.isError || !envelope?.ok) {
    const error = envelope?.error ?? { code: "MCP_ERROR", message: "Tool call failed" };
    throw new Error(error.code + ": " + error.message);
  }
  return envelope.data;
}`;
}

export function snippet(tab: number, origin: string) {
  const base = origin || "http://127.0.0.1:3000";
  if (tab === 1) return `# Discover the drop, then read its reservation policy.
ALLOCA=${base}

curl "$ALLOCA/api/v1/drops?state=active"

DROP=${demo.drop}
curl "$ALLOCA/api/v1/drops/$DROP/policy"

# Read the confirmed customer purchase.
curl "$ALLOCA/api/v1/transactions/${demo.purchase}"`;
  if (tab === 2) return `${mcpWorkflowSnippet(0, base)}

const drops = await call("list_drops", { state: "active", limit: 5 });
console.log(drops.items);`;
  return `// Run in the agent's own runtime, with its own signer.
import { Transaction } from "@mysten/sui/transactions";

const response = await fetch("${base}/api/v1/reservations/prepare", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ dropId, permitId, customer, agent }),
});
const reply = await response.json();
if (!reply.ok) throw new Error(reply.error.message);

const tx = Transaction.fromKind(reply.data.transactionKind);
tx.setSender(reply.data.expectedSigner);
// Review, then sign with the authorised agent's wallet.
// Verify the returned digest; preparation is not a hold.`;
}
