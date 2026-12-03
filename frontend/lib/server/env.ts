import { NETWORK, resolveContractAddress } from "../config";

/** Server-side configuration. Everything is an environment variable; nothing is persisted. */
export interface ServerConfig {
  rpcUrl: string;
  contractAddress: string;
  contractAddressSource: "default" | "environment" | "invalid-environment";
  corsOrigins: string[];
  relayEnabled: boolean;
  maxBodyBytes: number;
}

export function serverConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  const pick = (name: string): string | undefined => env[`AGENTAPI_${name}`] ?? env[`AGENTCALL_${name}`]; // AGENTCALL_* is the previous name, still honoured
  const addr = resolveContractAddress(pick("CONTRACT_ADDRESS") ?? env.NEXT_PUBLIC_AGENTAPI_CONTRACT_ADDRESS ?? env.NEXT_PUBLIC_AGENTCALL_CONTRACT_ADDRESS);
  return {
    // GENLAYER_RPC_URL exists so tests can point the real SDK at a local server. /health?deep=true verifies the chain id.
    rpcUrl: env.GENLAYER_RPC_URL?.trim() || NETWORK.rpcUrl,
    contractAddress: addr.address,
    contractAddressSource: addr.source,
    corsOrigins: (pick("CORS_ORIGINS") ?? "*").split(",").map((s) => s.trim()).filter(Boolean),
    relayEnabled: pick("ENABLE_RELAY") === "true",
    maxBodyBytes: Number(pick("MAX_BODY_BYTES")) > 0 ? Number(pick("MAX_BODY_BYTES")) : 262_144,
  };
}
