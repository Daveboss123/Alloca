import assert from "node:assert/strict";
import { test } from "node:test";
import { countdownUrgency, formatCountdown, formatCountdownMs, remainingMs } from "../src/lib/site/countdown.ts";
import { buildPermitDraft } from "../src/lib/site/permit.ts";

const now = 1_800_000_000_000;

test("countdown formats hours, minutes, seconds, exact zero and expired holds", () => {
  assert.equal(formatCountdown(String(now + 3_725_000), now), "01:02:05");
  assert.equal(formatCountdown(String(now + 222_000), now), "03:42");
  assert.equal(formatCountdown(String(now + 45_000), now), "00:45");
  assert.equal(formatCountdown(String(now), now), "00:00");
  assert.equal(formatCountdown(String(now - 1), now), "00:00");
  assert.equal(formatCountdown(String(now + 1), now), "00:01");
  assert.equal(formatCountdownMs(0), "00:00");
  assert.equal(formatCountdownMs(-500), "00:00");
  assert.equal(formatCountdown("not-a-time", now), "00:00");
});

test("countdown boundary and urgency change when the reservation deadline changes", () => {
  assert.equal(remainingMs(String(now + 5_000), now), 5_000);
  assert.equal(remainingMs(String(now - 5_000), now), 0);
  assert.equal(countdownUrgency(String(now + 61_000), now), "normal");
  assert.equal(countdownUrgency(String(now + 60_000), now), "soon");
  assert.equal(countdownUrgency(String(now + 1), now), "soon");
  assert.equal(countdownUrgency(String(now), now), "ended");
  assert.equal(countdownUrgency(String(now - 1), now), "ended");
  const firstDeadline = String(now + 120_000);
  const replacementDeadline = String(now + 30_000);
  assert.equal(formatCountdown(firstDeadline, now), "02:00");
  assert.equal(formatCountdown(replacementDeadline, now), "00:30");
  assert.equal(countdownUrgency(firstDeadline, now), "normal");
  assert.equal(countdownUrgency(replacementDeadline, now), "soon");
});

test("permit review validation preserves exact amounts, expiry and limits", () => {
  const agent = "0x8e0bed84e791666dd42ef454af27cb8f92895c1a358fbc187f94871b6a6de509";
  const valid = buildPermitDraft({ agent, ceiling: "0.001", minutes: "60", uses: "1" }, now);
  assert.equal(valid.ok, true);
  if (!valid.ok) return;
  assert.equal(valid.draft.agent, agent);
  assert.equal(valid.draft.maxPriceMist, "1000000");
  assert.equal(valid.draft.expiresAtMs, String(now + 3_600_000));
  assert.equal(valid.draft.usageLimit, "1");

  assert.deepEqual(buildPermitDraft({ agent: "not-an-address", ceiling: "0.001", minutes: "60", uses: "1" }, now), { ok: false, error: "Enter a valid Sui agent address." });
  const badCeiling = buildPermitDraft({ agent, ceiling: "1.0000000001", minutes: "60", uses: "1" }, now);
  assert.equal(badCeiling.ok, false);
  assert.match(badCeiling.ok ? "" : badCeiling.error, /SUI amount/);
  assert.equal(buildPermitDraft({ agent, ceiling: "0.001", minutes: "0", uses: "1" }, now).ok, false);
  assert.equal(buildPermitDraft({ agent, ceiling: "0.001", minutes: "1441", uses: "1" }, now).ok, false);
  assert.equal(buildPermitDraft({ agent, ceiling: "0.001", minutes: "60", uses: "0" }, now).ok, false);
  assert.equal(buildPermitDraft({ agent, ceiling: "0.001", minutes: "60", uses: "10000" }, now).ok, false);
  assert.equal(buildPermitDraft({ agent, ceiling: "-1", minutes: "60", uses: "1" }, now).ok, false);
});
