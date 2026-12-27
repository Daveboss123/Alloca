export type PermitFormValues = {
  agent: string;
  ceiling: string;
  minutes: string;
  uses: string;
};

export type PermitDraft = {
  agent: string;
  ceiling: string;
  maxPriceMist: string;
  minutes: string;
  expiresAtMs: string;
  usageLimit: string;
};

const addressLike = (value: string) => /^0x[\da-fA-F]{1,64}$/.test(value.trim());

function mist(value: string): string {
  const text = value.trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,9})?$/.test(text)) throw new Error("Use a valid SUI amount with up to nine decimal places.");
  const [whole, decimal = ""] = text.split(".");
  const result = BigInt(whole) * 1_000_000_000n + BigInt(decimal.padEnd(9, "0"));
  if (result > 18_446_744_073_709_551_615n) throw new Error("The SUI amount is too large.");
  return String(result);
}

/**
 * Validate the customer's permit form and freeze the values shown in the review step.
 * No wallet request is prepared here; the review must be confirmed before signing.
 */
export function buildPermitDraft(values: PermitFormValues, nowMs: number): { ok: true; draft: PermitDraft } | { ok: false; error: string } {
  const agent = values.agent.trim();
  if (!addressLike(agent)) return { ok: false, error: "Enter a valid Sui agent address." };
  try {
    const ceiling = values.ceiling.trim();
    const maxPriceMist = mist(ceiling);
    const minutesText = values.minutes.trim();
    const minutes = /^\d+$/.test(minutesText) ? BigInt(minutesText) : 0n;
    const usageLimit = values.uses.trim();
    if (!/^[1-9]\d{0,3}$/.test(usageLimit) || minutes < 1n || minutes > 1440n) {
      return { ok: false, error: "Use 1–1440 minutes and a positive use count." };
    }
    const expiresAtMs = String(BigInt(Math.trunc(nowMs)) + 60_000n * minutes);
    return { ok: true, draft: { agent, ceiling, maxPriceMist, minutes: String(minutes), expiresAtMs, usageLimit } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Invalid permit details." };
  }
}
