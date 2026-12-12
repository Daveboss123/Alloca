import { isIP } from "node:net";
import type { Environment } from "./config.ts";
import { ApiError, chainUnavailable } from "./errors.ts";
import { address, customerInput, digest, dropIdInput, eventsQuery, listQuery, ownerQuery, parse, permitIdInput, proposalInput, receiptIdInput, rejectionsQuery, releaseInput, reservationInput, reservationQuery, reserveInput, verifyInput } from "./input.ts";
import type { AllocaService } from "./service.ts";

export type LoadService = () => AllocaService | Promise<AllocaService>;
export const uncached = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export function publicError(error: unknown) {
  if (error instanceof ApiError) return error;
  // Avoid logging headers, wallet material, and RPC URLs; upstream errors can contain all three.
  console.error("[Alloca] Backend or upstream request failed:", error instanceof Error ? error.constructor.name : typeof error);
  return chainUnavailable();
}

// Per-process emergency guard. Only trust a client IP header installed by a controlled ingress.
export function rateGuard(env: Environment = process.env, now: () => number = Date.now) {
  const ipHeader = env.ALLOCA_CLIENT_IP_HEADER?.toLowerCase();
  const configured = Number(env.ALLOCA_REQUESTS_PER_MINUTE ?? 90);
  const max = Number.isInteger(configured) && configured >= 1 && configured <= 1000 ? configured : 90;
  let window = -1;
  let total = 0;
  const perIP = new Map<string, number>();
  return (req: Request) => {
    const current = Math.floor(now() / 60_000);
    if (current !== window) { window = current; total = 0; perIP.clear(); }
    const raw = ipHeader && /^[a-z0-9-]+$/.test(ipHeader) ? req.headers.get(ipHeader) : null;
    const ip = raw?.trim();
    const client = ip && isIP(ip) ? ip : null;
    const count = client ? perIP.get(client) ?? 0 : 0;
    if (total >= max || (client && count >= Math.max(1, Math.floor(max / 2)))) {
      throw new ApiError("RATE_LIMITED", 429, "Too many requests. Retry after the current window.");
    }
    total++;
    if (client) perIP.set(client, count + 1);
  };
}

export function checkOrigin(req: Request, env: Environment = process.env) {
  const origin = req.headers.get("origin");
  if (origin === null) return;
  const trusted = (env.ALLOCA_ALLOWED_ORIGINS ?? "").split(",").map((entry) => entry.trim()).filter(Boolean);
  if (env.VERCEL_URL) trusted.push(`https://${env.VERCEL_URL}`);
  const url = new URL(req.url);
  const loopback = ["localhost", "127.0.0.1", "[::1]"];
  if (loopback.includes(url.hostname)) {
    try {
      const from = new URL(origin);
      // Next can normalise the request host to localhost. Accept only loopback
      // aliases on the same scheme and port, not arbitrary local origins.
      if (from.origin === origin && loopback.includes(from.hostname) && from.protocol === url.protocol && from.port === url.port) return;
    } catch { /* invalid and opaque origins must still be rejected */ }
  }
  if (!trusted.includes(origin) || origin === "null") throw new ApiError("ORIGIN_FORBIDDEN", 403, "This browser origin is not allowed to call the backend.");
}

export async function readJson(req: Request, limit = 16_384): Promise<unknown> {
  if (req.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json") {
    throw new ApiError("UNSUPPORTED_MEDIA_TYPE", 415, "Send an application/json body.");
  }
  if (Number(req.headers.get("content-length")) > limit) throw new ApiError("BODY_TOO_LARGE", 413, "The JSON request body is too large.");
  const stream = req.body?.getReader();
  if (!stream) throw new ApiError("INVALID_JSON", 400, "A JSON body is required.");
  let byteCount = 0;
  let text = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    while (true) {
      const { value, done } = await stream.read();
      if (done) break;
      byteCount += value.byteLength;
      if (byteCount > limit) {
        void stream.cancel().catch(() => {});
        throw new ApiError("BODY_TOO_LARGE", 413, "The JSON request body is too large.");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("INVALID_JSON", 400, "The request body is not valid UTF-8 JSON.");
  } finally {
    stream.releaseLock();
  }
}

function query(req: Request) {
  if (req.url.length > 4096) throw new ApiError("INVALID_INPUT", 400, "The request URL is too long.");
  const entries = [...new URL(req.url).searchParams];
  if (new Set(entries.map(([key]) => key)).size !== entries.length) throw new ApiError("INVALID_INPUT", 400, "Query fields must not repeat.");
  return Object.fromEntries(entries);
}

function rejectQuery(req: Request) {
  if (Object.keys(query(req)).length) throw new ApiError("INVALID_INPUT", 400, "This endpoint does not accept query parameters.");
}

export async function rest(req: Request, path: string[], load: LoadService, guard: (req: Request) => void) {
  try {
    checkOrigin(req);
    guard(req);
    const result = await dispatch(req, path, load);
    return Response.json({ ok: true, data: result }, { headers: uncached });
  } catch (err) {
    const error = publicError(err);
    return Response.json({ ok: false, error: error.body() }, { status: error.status, headers: {
      ...uncached, ...(error.status === 429 ? { "Retry-After": "60" } : {}),
      ...(error.status === 405 && typeof error.details === "string" ? { Allow: error.details } : {}),
    } });
  }
}

async function dispatch(req: Request, path: string[], load: LoadService): Promise<unknown> {
  const [root, a, b, c] = path;
  const method = req.method;
  const requireMethod = (allowed: "GET" | "POST") => {
    if (method !== allowed && !(method === "HEAD" && allowed === "GET")) throw new ApiError("METHOD_NOT_ALLOWED", 405, `Use ${allowed} for this endpoint.`, allowed);
  };
  if (path.length === 1 && root === "protocol") {
    requireMethod("GET"); rejectQuery(req); return (await load()).protocol();
  }
  if (path.length === 1 && root === "drops") {
    requireMethod("GET"); const args = parse(listQuery, query(req)); return (await load()).listDrops(args);
  }
  if (root === "drops" && a && path.length <= 4) {
    const { dropId } = parse(dropIdInput, { dropId: a });
    if (path.length === 2) {
      requireMethod("GET"); rejectQuery(req); return (await load()).drop(dropId);
    }
    if (path.length === 3 && b === "policy") {
      requireMethod("GET"); rejectQuery(req); return (await load()).policy(dropId);
    }
    if (path.length === 3 && b === "reservations") {
      requireMethod("GET"); const args = parse(reservationQuery, query(req)); return (await load()).reservations(dropId, args);
    }
    if (path.length === 4 && b === "reservations") {
      requireMethod("GET"); rejectQuery(req);
      const args = parse(reservationInput, { dropId, reservationNumber: c });
      return (await load()).reservation(args.dropId, args.reservationNumber);
    }
    if (path.length === 4 && b === "customers") {
      requireMethod("GET"); rejectQuery(req);
      const args = parse(customerInput, { dropId, customer: c }); return (await load()).customer(args.dropId, args.customer);
    }
  }
  if (path.length === 1 && root === "permits") {
    requireMethod("GET"); const args = parse(ownerQuery, query(req)); return (await load()).permits(args);
  }
  if (path.length === 2 && root === "permits") {
    requireMethod("GET"); rejectQuery(req); const args = parse(permitIdInput, { permitId: a }); return (await load()).permit(args.permitId);
  }
  if (path.length === 1 && root === "receipts") {
    requireMethod("GET"); const args = parse(ownerQuery, query(req)); return (await load()).receipts(args);
  }
  if (path.length === 2 && root === "receipts") {
    requireMethod("GET"); rejectQuery(req); const args = parse(receiptIdInput, { receiptId: a }); return (await load()).receipt(args.receiptId);
  }
  if (path.length === 1 && root === "events") {
    requireMethod("GET"); const args = parse(eventsQuery, query(req)); return (await load()).events(args);
  }
  if (path.length === 1 && root === "rejections") {
    requireMethod("GET"); const args = parse(rejectionsQuery, query(req)); return (await load()).rejections(args);
  }
  if (path.length === 2 && root === "transactions" && a === "prepare") {
    requireMethod("POST"); rejectQuery(req); const args = parse(proposalInput, await readJson(req)); return (await load()).prepare(args);
  }
  if (path.length === 2 && root === "transactions") {
    requireMethod("GET"); rejectQuery(req); const args = parse(digest, a); return (await load()).transaction(args);
  }
  if (path.length === 2 && root === "reservations") {
    switch (a) {
      case "eligibility": {
        requireMethod("POST"); rejectQuery(req); const args = parse(reserveInput, await readJson(req)); return (await load()).eligibility(args);
      }
      case "prepare": {
        requireMethod("POST"); rejectQuery(req); const args = parse(reserveInput, await readJson(req)); return (await load()).prepare({ action: "reserve", ...args });
      }
      case "release-expired": {
        requireMethod("POST"); rejectQuery(req); const args = parse(releaseInput, await readJson(req)); return (await load()).prepare({ action: "release_expired", ...args });
      }
      case "verify": {
        requireMethod("POST"); rejectQuery(req); const { digest, ...args } = parse(verifyInput, await readJson(req)); return (await load()).verifyReservation(digest, args);
      }
    }
  }
  throw new ApiError("ROUTE_NOT_FOUND", 404, "This Alloca API endpoint does not exist.");
}
