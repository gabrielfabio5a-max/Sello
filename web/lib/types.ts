export type SelloRecord = {
  fingerprint: `0x${string}`;
  title: string;
  registeredBy: `0x${string}`;
  registeredAt: number;
  txHash?: `0x${string}`;
  blockNumber?: number;
  source: "chain" | "local";
};