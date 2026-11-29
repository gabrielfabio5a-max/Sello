import { NextResponse, type NextRequest } from "next/server";
import { decodeAbiParameters } from "viem";
import {
  CONTRACT_ADDRESS,
  DEPLOYMENT_BLOCK,
  FINGERPRINT_EVENT_TOPIC,
} from "@/lib/contract";

export const dynamic = "force-dynamic";

const SNOWTRACE_API = "https://api-testnet.snowtrace.io/api";

type SnowtraceLog = {
  topics: string[];
  data: `0x${string}`;
  blockNumber: string;
  timeStamp: string;
  transactionHash: `0x${string}`;
};

type SelloItem = {
  fingerprint: `0x${string}`;
  registeredBy: `0x${string}`;
  registeredAt: number;
  title: string;
  txHash: `0x${string}`;
  blockNumber: number;
};

const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const FINGERPRINT_PATTERN = /^0x[0-9a-fA-F]{64}$/;

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address");
  const fingerprint = request.nextUrl.searchParams.get("fingerprint");

  if (address && !ADDRESS_PATTERN.test(address)) {
    return NextResponse.json({ error: "Dirección inválida" }, { status: 400 });
  }
  if (fingerprint && !FINGERPRINT_PATTERN.test(fingerprint)) {
    return NextResponse.json({ error: "Huella inválida" }, { status: 400 });
  }
  if (!address && !fingerprint) {
    return NextResponse.json(
      { error: "Indica address o fingerprint" },
      { status: 400 },
    );
  }

  const url =
    `${SNOWTRACE_API}?module=logs&action=getLogs` +
    `&fromBlock=${DEPLOYMENT_BLOCK}&toBlock=latest` +
    `&address=${CONTRACT_ADDRESS}&topic0=${FINGERPRINT_EVENT_TOPIC}` +
    `&apikey=placeholder`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    const payload = (await response.json()) as {
      status?: string;
      result?: unknown;
    };

    if (payload.status !== "1" || !Array.isArray(payload.result)) {
      return NextResponse.json({ items: [] });
    }

    const items: SelloItem[] = [];
    for (const log of payload.result as SnowtraceLog[]) {
      if (!log.topics?.[2] || !log.data) continue;
      try {
        const [rawTimestamp, title] = decodeAbiParameters(
          [
            { type: "uint64", name: "registeredAt" },
            { type: "string", name: "title" },
          ],
          log.data,
        );
        items.push({
          fingerprint: log.topics[1] as `0x${string}`,
          registeredBy: `0x${log.topics[2].slice(26)}` as `0x${string}`,
          registeredAt:
            Number(rawTimestamp) > 0
              ? Number(rawTimestamp)
              : Number(log.timeStamp ?? 0),
          title,
          txHash: log.transactionHash,
          blockNumber: Number(log.blockNumber ?? 0),
        });
      } catch {
        // log con formato inesperado: se omite
      }
    }

    const filtered = items
      .filter((item) =>
        address ? item.registeredBy.toLowerCase() === address.toLowerCase() : true,
      )
      .filter((item) =>
        fingerprint
          ? item.fingerprint.toLowerCase() === fingerprint.toLowerCase()
          : true,
      )
      .sort((a, b) => b.registeredAt - a.registeredAt);

    return NextResponse.json({ items: filtered });
  } catch {
    return NextResponse.json({ items: [] }, { status: 502 });
  }
}