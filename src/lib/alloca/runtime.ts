import { getConfig } from "./config.ts";
import { rateGuard } from "./http.ts";
import { SuiReader } from "./reader.ts";
import { AllocaService } from "./service.ts";
import { buildKind } from "./transactions.ts";

let runtime: { reader: SuiReader; service: AllocaService } | undefined;

export async function loadService() {
  if (!runtime) {
    const config = getConfig();
    const reader = new SuiReader(config);
    runtime = { reader, service: new AllocaService(config, reader, (input) => buildKind(reader.client, config, input)) };
  }
  await runtime.reader.assertNetwork();
  return runtime.service;
}

export const guardRequest = rateGuard();
