import type { SuiGrpcClient } from "@mysten/sui/grpc";
import { Transaction } from "@mysten/sui/transactions";
import type { ProtocolConfig } from "./model.ts";
import type { BuildInput } from "./service.ts";

type DropTerms = Extract<BuildInput, { action: "create_drop" }>;
const terms = (tx: Transaction, input: Omit<DropTerms, "action" | "payout">) => [
  tx.pure.string(input.name), tx.pure.string(input.description), tx.pure.string(input.imageUri),
  tx.pure.u64(input.priceMist), tx.pure.u64(input.supply), tx.pure.u64(input.customerCap), tx.pure.u64(input.holdMs),
];

export function transactionFor(config: ProtocolConfig, input: BuildInput) {
  const tx = new Transaction();
  tx.setSender(input.action === "reserve" ? input.agent : input.signer);
  const call = (...args: NonNullable<Parameters<Transaction["moveCall"]>[0]["arguments"]>) => tx.moveCall({
    target: `${config.packageId}::protocol::${input.action}`,
    arguments: args,
  });
  switch (input.action) {
    case "create_drop": call(tx.object(config.registryId), ...terms(tx, input), tx.pure.address(input.payout)); break;
    case "update_drop": call(tx.object(input.dropId), ...terms(tx, input)); break;
    case "activate_drop": case "pause_drop": case "close_drop": case "withdraw_proceeds": call(tx.object(input.dropId)); break;
    case "create_permit": call(tx.object(input.dropId), tx.pure.address(input.agent), tx.pure.u64(input.expiresAtMs), tx.pure.u64(input.maxPriceMist), tx.pure.u64(input.usageLimit), tx.object.clock()); break;
    case "revoke_permit": call(tx.object(input.permitId)); break;
    case "reserve": call(tx.object(input.dropId), tx.object(input.permitId), tx.pure.address(input.customer), tx.object.clock()); break;
    case "release_expired": call(tx.object(input.dropId), tx.pure.address(input.customer), tx.pure.u64(input.reservationNumber), tx.object.clock()); break;
    case "release_own": call(tx.object(input.dropId), tx.pure.u64(input.reservationNumber), tx.object.clock()); break;
    case "purchase": call(tx.object(input.dropId), tx.pure.u64(input.reservationNumber), tx.coin({ balance: input.lockedPriceMist }), tx.object.clock()); break;
  }
  return tx;
}

export async function buildKind(client: SuiGrpcClient, config: ProtocolConfig, input: BuildInput) {
  const bytes = await transactionFor(config, input).build({ client, onlyTransactionKind: true });
  return Buffer.from(bytes).toString("base64");
}
