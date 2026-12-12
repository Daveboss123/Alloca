import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { checkOrigin, publicError, readJson, uncached } from "./http.ts";
import type { LoadService } from "./http.ts";
import { dropIdInput, listInput, parse, permitIdInput, releaseInput, reservationInput, reserveInput, transactionInput } from "./input.ts";
import type { AllocaService } from "./service.ts";

export function makeMcpServer(load: LoadService) {
  const server = new McpServer({ name: "alloca", version: "0.1.0" }, {
    instructions: "Alloca exposes public Sui reads and unsigned transaction proposals. The tools never sign or submit. For a reservation, only the exact authorised agent signs with its own wallet; verify the digest before reporting success. Only the customer can pay.",
  });
  function tool<S extends z.ZodObject>(name: string, title: string, description: string, inputSchema: S, run: (service: AllocaService, input: z.output<S>) => Promise<unknown>) {
    // Widen the SDK boundary to an object; the exact schema is still used to validate the tool payload.
    const sdkSchema: z.ZodObject = inputSchema;
    server.registerTool(name, { title, description, inputSchema: sdkSchema, annotations: { readOnlyHint: true, openWorldHint: true } }, async (args) => {
      try {
        const input = parse(sdkSchema, args) as z.output<S>;
        const structuredContent = { ok: true, data: await run(await load(), input) };
        return { structuredContent, content: [{ type: "text", text: JSON.stringify(structuredContent) }] };
      } catch (cause) {
        const structuredContent = { ok: false, error: publicError(cause).body() };
        return { isError: true, structuredContent, content: [{ type: "text", text: JSON.stringify(structuredContent) }] };
      }
    });
  }
  tool("list_drops", "List drops", "Read the on-chain registry, newest first. Defaults to active drops. Pass nextCursor as before to continue.", listInput, (svc, args) => svc.listDrops(args));
  tool("get_drop_details", "Get drop details", "Read current inventory, terms, state and proceeds from the shared drop. Monetary amounts are decimal MIST strings.", dropIdInput, (svc, args) => svc.drop(args.dropId));
  tool("get_drop_policy", "Get drop policy", "Read reservation limits and payment and cleanup rules. An agent can never authorise customer payment.", dropIdInput, (svc, args) => svc.policy(args.dropId));
  tool("inspect_agent_permit", "Inspect agent permit", "Read the public shared permit: customer, authorised agent, drop, price ceiling, expiry, use count and revocation.", permitIdInput, (svc, args) => svc.permit(args.permitId));
  tool("check_reservation_eligibility", "Check reservation eligibility", "Advisory read against the Sui full node and Clock. It does not reserve or simulate a transaction. Move has the final say.", reserveInput, (svc, args) => svc.eligibility(args));
  tool("reserve_drop_item", "Prepare agent reservation", "Prepare an unsigned reservation transaction kind. The exact authorised agent must review, sign and submit with its own signer. This tool does not reserve inventory. Call get_transaction_details with the digest and original reservationRequest to verify.", reserveInput, (svc, args) => svc.prepare({ action: "reserve", ...args }));
  tool("get_reservation_status", "Get reservation status", "Read a reservation by drop ID and reservation number. Expired pending cleanup does not mean the unit has been released.", reservationInput, (svc, args) => svc.reservation(args.dropId, args.reservationNumber));
  tool("release_expired_reservation", "Prepare expiry cleanup", "Prepare an unsigned cleanup for an exact expired reservation. Any connected signer may submit. This tool itself does not release inventory or restore permit allowance.", releaseInput, (svc, args) => svc.prepare({ action: "release_expired", ...args }));
  tool("get_transaction_details", "Get transaction evidence", "Read chain execution status and Alloca events for a submitted digest. Pass reservationRequest to verify that a success proves that exact reservation, rather than an unrelated transaction.", transactionInput, (svc, args) => args.reservationRequest ? svc.verifyReservation(args.digest, args.reservationRequest) : svc.transaction(args.digest));
  return server;
}

function mcpError(status: number, code: number, message: string, data?: unknown) {
  return Response.json({ jsonrpc: "2.0", id: null, error: { code, message, ...(data === undefined ? {} : { data }) } }, { status, headers: {
    ...uncached, ...(status === 405 ? { Allow: "POST" } : {}), ...(status === 429 ? { "Retry-After": "60" } : {}),
  } });
}

export async function mcp(req: Request, load: LoadService, guard: (req: Request) => void) {
  try {
    checkOrigin(req);
    if (req.method !== "POST") return mcpError(405, -32000, "Alloca uses stateless Streamable HTTP. Use POST.");
    guard(req);
    const body = await readJson(req);
    if (!body || typeof body !== "object" || Array.isArray(body)) return mcpError(400, -32600, "Send one JSON-RPC message per request.");
    const server = makeMcpServer(load);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    try {
      await server.connect(transport);
      const res = await transport.handleRequest(req, { parsedBody: body });
      const headers = new Headers(res.headers);
      for (const [name, value] of Object.entries(uncached)) headers.set(name, value);
      return new Response(res.body, { status: res.status, headers });
    } finally {
      await server.close();
    }
  } catch (err) {
    const error = publicError(err);
    return mcpError(error.status, error.code === "INVALID_JSON" ? -32700 : -32000, error.message, error.body());
  }
}
