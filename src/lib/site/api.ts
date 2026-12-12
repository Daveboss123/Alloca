import type { AllocaService } from "../alloca/service";
import type { ProposalInput } from "../alloca/input";

export type ReadOf<K extends Exclude<keyof AllocaService, "config">> = Awaited<ReturnType<AllocaService[K]>>;
export type Drop = ReadOf<"drop">["drop"];
export type Permit = ReadOf<"permit">["permit"];
export type Reservation = ReadOf<"reservation">["reservation"];
export type Proposal = ReadOf<"prepare">;
export type TxEvidence = ReadOf<"transaction">["transaction"];
export type { ProposalInput };

export class RequestError extends Error {
  constructor(message: string, public code: string, public status: number) { super(message); }
}

export async function readApi<T>(path: string, options?: { body?: unknown; signal?: AbortSignal }): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, {
    cache: "no-store", signal: options?.signal,
    ...(options?.body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(options.body) }),
  });
  const envelope = await response.json().catch(() => null) as { ok?: boolean; data?: T; error?: { code?: string; message?: string } } | null;
  if (!response.ok || !envelope?.ok || envelope.data === undefined) {
    throw new RequestError(envelope?.error?.message ?? "No response from the Alloca API. Try refreshing.", envelope?.error?.code ?? "UNAVAILABLE", response.status);
  }
  return envelope.data;
}

export const short = (value: string) => value.length > 17 ? `${value.slice(0, 8)}…${value.slice(-6)}` : value;
export const addressLike = (value: string) => /^0x[\da-fA-F]{1,64}$/.test(value.trim());
export const digestLike = (value: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value.trim());
export const canonical = (value: string) => `0x${value.trim().replace(/^0x/i, "").toLowerCase().padStart(64, "0")}`;
export const sameAddress = (a: string, b: string) => canonical(a) === canonical(b);
const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
export function sui(mist: string) {
  const n = BigInt(mist);
  const fraction = (n % 1_000_000_000n).toString().padStart(9, "0").replace(/0+$/, "");
  // Group the whole part from the exact integer; never round a protocol amount through Number.
  return `${integer.format(n / 1_000_000_000n)}${fraction ? `.${fraction}` : ""}`;
}
export function mist(value: string) {
  const text = value.trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,9})?$/.test(text)) throw new Error("Use a valid SUI amount with up to nine decimal places.");
  const [whole, decimal = ""] = text.split(".");
  const result = BigInt(whole) * 1_000_000_000n + BigInt(decimal.padEnd(9, "0"));
  if (result > 18_446_744_073_709_551_615n) throw new Error("The SUI amount is too large.");
  return String(result);
}
export function duration(ms: string) {
  const value = BigInt(ms);
  if (value % 60_000n === 0n) return `${value / 60_000n} min`;
  if (value % 1000n === 0n) return `${value / 1000n} sec`;
  return `${value} ms`;
}
const utc = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const timestamp = (ms: string | null) => {
  if (!ms || !Number.isFinite(Number(ms))) return "Not available";
  const date = new Date(Number(ms));
  return Number.isNaN(date.valueOf()) ? "Not available" : `${utc.format(date)} UTC`;
};
