import { demo } from "./evidence";

export const interfaces = ["TypeScript", "REST / cURL", "MCP"] as const;
export function snippet(tab: number, origin: string) {
  const base = origin || "http://127.0.0.1:3000";
  if (tab === 1) return `# Discover the drop, then read its reservation policy.
ALLOCA=${base}

curl "$ALLOCA/api/v1/drops?state=active"

DROP=${demo.drop}
curl "$ALLOCA/api/v1/drops/$DROP/policy"

# Read the confirmed customer purchase.
curl "$ALLOCA/api/v1/transactions/${demo.purchase}"`;
  if (tab === 2) return `import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport }
  from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const client = new Client({ name: "my-agent", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(
  new URL("${base}/api/mcp")
));
try {
  const reply = await client.callTool({ name: "list_drops", arguments: {} });
  console.log(reply.structuredContent);
} finally { await client.close(); }`;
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
