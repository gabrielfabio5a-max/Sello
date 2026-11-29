export const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ??
  "0x0000000000000000000000000000000000000000") as `0x${string}`;

export const FUJI_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 43113);

export const FUJI_RPC_URL = "https://api.avax-test.network/ext/bc/C/rpc";
export const SNOWTRACE_URL = "https://testnet.snowtrace.io";
export const FAUCET_URL = "https://faucet.avax.network/";

export const DEPLOYMENT_BLOCK = 61638400;

export const FINGERPRINT_EVENT_TOPIC =
  "0x625d45c3f0c3c4049ff7d9ff0a70e0af315bbba6cc246116fd4a3def5052e42e" as const;

export const selloRegistryAbi = [
  {
    type: "function",
    name: "registerFingerprint",
    stateMutability: "nonpayable",
    inputs: [
      { name: "fingerprint", type: "bytes32" },
      { name: "title", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "verifyFingerprint",
    stateMutability: "view",
    inputs: [{ name: "fingerprint", type: "bytes32" }],
    outputs: [
      { name: "registered", type: "bool" },
      { name: "registeredBy", type: "address" },
      { name: "registeredAt", type: "uint64" },
      { name: "title", type: "string" },
    ],
  },
  {
    type: "function",
    name: "totalFingerprints",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;