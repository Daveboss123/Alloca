import { ApiError } from "./errors.ts";
import { address } from "./input.ts";
import type { ProtocolConfig } from "./model.ts";

const notConfigured = () => new ApiError("BACKEND_NOT_CONFIGURED", 503, "Configure the Alloca package and shared registry for Sui Testnet or localnet.");
export type Environment = Readonly<Record<string, string | undefined>>;

function endpoint(value: string, network: ProtocolConfig["network"]) {
  try {
    const url = new URL(value);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (network === "localnet" ? !loopback : url.protocol !== "https:") throw new Error();
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.hash) throw new Error();
    return value;
  } catch {
    throw notConfigured();
  }
}

export function getConfig(env: Environment = process.env): ProtocolConfig {
  const network = env.SUI_NETWORK ?? "testnet";
  if (network !== "testnet" && network !== "localnet") throw notConfigured();
  const packageId = address.safeParse(env.ALLOCA_PACKAGE_ID);
  const registryId = address.safeParse(env.ALLOCA_REGISTRY_ID);
  if (!packageId.success || !registryId.success || [packageId.data, registryId.data].some((id) => /^0x0+$/.test(id))) throw notConfigured();
  const grpcUrl = endpoint(env.SUI_GRPC_URL ?? (network === "testnet" ? "https://fullnode.testnet.sui.io:443" : "http://127.0.0.1:9000"), network);
  const graphql = env.SUI_GRAPHQL_URL ?? (network === "testnet" ? "https://graphql.testnet.sui.io/graphql" : "");
  return { network, packageId: packageId.data, registryId: registryId.data, grpcUrl, graphqlUrl: graphql ? endpoint(graphql, network) : null };
}
