"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  useBalance,
  useConnect,
  useConnection,
  useConnectors,
  useDisconnect,
  useSwitchChain,
} from "wagmi";
import { avalancheFuji } from "wagmi/chains";
import { formatEther } from "viem";
import { FAUCET_URL, FUJI_CHAIN_ID } from "@/lib/contract";
import { errorMessage, shortAddress } from "@/lib/format";
import { Icon } from "./icons";

function Chip({
  tone,
  children,
}: {
  tone: "emerald" | "amber" | "slate" | "red";
  children: ReactNode;
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    slate: "bg-slate-100 text-slate-600 ring-slate-200",
    red: "bg-red-50 text-red-700 ring-red-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function friendlyConnectError(message: string | null): string | null {
  if (!message) return null;
  if (/provider not found|not detected|no injected/i.test(message)) {
    return "No encontramos una wallet instalada en este navegador. Instala MetaMask, Core o Rabby y recarga la página.";
  }
  if (/user rejected|denied|rejected the request/i.test(message)) {
    return "Cancelaste la solicitud en tu wallet.";
  }
  return message;
}

export function WalletBar() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { address, isConnected, chain } = useConnection();
  const connectors = useConnectors();
  const { connect, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const connected = mounted && isConnected;
  const onFuji = connected && chain?.id === avalancheFuji.id;

  const { data: balance } = useBalance({
    address,
    chainId: avalancheFuji.id,
    query: { enabled: Boolean(onFuji && address), refetchInterval: 15_000 },
  });
  const noFunds = Boolean(onFuji && balance && balance.value === 0n);

  const connectMessage = friendlyConnectError(errorMessage(error));

  function handleConnect() {
    const connector = connectors[0];
    if (connector) connect({ connector });
  }

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/85 px-4 py-3 shadow-sm ring-1 ring-slate-200 backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-700 text-white shadow-sm">
            <Icon name="shield" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight">Sello</p>
            <p className="text-xs text-slate-500">
              Integridad verificable en Avalanche Fuji
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {connected ? (
            onFuji ? (
              <Chip tone="emerald">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Fuji · {FUJI_CHAIN_ID}
              </Chip>
            ) : (
              <Chip tone="amber">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Otra red
              </Chip>
            )
          ) : (
            <Chip tone="slate">
              <Icon name="wallet" className="h-3.5 w-3.5" />
              Sin wallet
            </Chip>
          )}

          {connected && balance ? (
            <Chip tone={noFunds ? "amber" : "slate"}>
              {formatEther(balance.value).slice(0, 7)} {balance.symbol}
            </Chip>
          ) : null}

          {connected && address ? (
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 font-mono text-xs text-slate-700 ring-1 ring-slate-200">
              {shortAddress(address)}
            </span>
          ) : null}

          {connected ? (
            <button
              type="button"
              onClick={() => disconnect()}
              className="rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              Salir
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon name="wallet" className="h-4 w-4" />
              {isPending ? "Conectando…" : "Conectar wallet"}
            </button>
          )}
        </div>
      </header>

      {connectMessage ? (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{connectMessage}</p>
        </div>
      ) : null}

      {connected && !onFuji ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <p>Tu wallet está en otra red. Sello funciona en Avalanche Fuji.</p>
          <button
            type="button"
            onClick={() => switchChain({ chainId: avalancheFuji.id })}
            disabled={isSwitching}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
          >
            {isSwitching ? "Cambiando…" : "Cambiar a Fuji"}
          </button>
        </div>
      ) : null}

      {noFunds ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <p>Tu wallet no tiene AVAX de prueba en Fuji. Necesitas un poco para sellar.</p>
          <a
            href={FAUCET_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Pedir AVAX
            <Icon name="external" className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : null}
    </div>
  );
}