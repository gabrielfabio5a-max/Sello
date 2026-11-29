"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useConnect, useConnection, useConnectors } from "wagmi";
import { SNOWTRACE_URL } from "@/lib/contract";
import { formatDate, shortAddress, shortHash } from "@/lib/format";
import { listLocalRecords } from "@/lib/local-records";
import type { SelloRecord } from "@/lib/types";
import { Icon } from "./icons";

type ChainItem = Omit<SelloRecord, "source">;

export function ProfileTab({
  onVerify,
  onGoVerify,
}: {
  onVerify: (fingerprint: `0x${string}`) => void;
  onGoVerify: () => void;
}) {
  const { address, isConnected } = useConnection();
  const connectors = useConnectors();
  const { connect, isPending: isConnecting } = useConnect();
  const [copied, setCopied] = useState<string | null>(null);

  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ["sellos", address],
    queryFn: async () => {
      const response = await fetch(`/api/sellos?address=${address}`);
      if (!response.ok) throw new Error("No se pudo consultar el historial");
      return (await response.json()) as { items: ChainItem[] };
    },
    enabled: Boolean(address),
    staleTime: 30_000,
    retry: false,
  });

  const items = useMemo(() => {
    if (!address) return [];
    const chainItems: SelloRecord[] = (data?.items ?? []).map((item) => ({
      ...item,
      source: "chain" as const,
    }));
    const seen = new Set(chainItems.map((item) => item.fingerprint));
    const local = listLocalRecords(address).filter(
      (item) => !seen.has(item.fingerprint),
    );
    return [...chainItems, ...local].sort(
      (a, b) => b.registeredAt - a.registeredAt,
    );
  }, [address, data]);

  function copy(fingerprint: string) {
    void navigator.clipboard.writeText(fingerprint);
    setCopied(fingerprint);
    window.setTimeout(() => setCopied(null), 1500);
  }

  if (!isConnected) {
    return (
      <section className="fade-up rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Icon name="lock" className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold">
          Conecta tu wallet para ver tus sellos
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Tu bóveda se arma con los registros que firmó tu dirección en el
          contrato de Fuji. Sello solo consulta: nunca pide tu clave ni mueve
          fondos.
        </p>
        <button
          type="button"
          onClick={() => {
            const connector = connectors[0];
            if (connector) connect({ connector });
          }}
          disabled={isConnecting}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-60"
        >
          <Icon name="wallet" className="h-4 w-4" />
          {isConnecting ? "Conectando…" : "Conectar wallet"}
        </button>
        <p className="mt-3 text-xs text-slate-500">
          ¿Aún no tienes? Instala MetaMask, Core o Rabby y cambia a Avalanche
          Fuji (Chain ID 43113).
        </p>
      </section>
    );
  }

  return (
    <div className="grid gap-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
              Bóveda personal
            </p>
            <h2 className="mt-1 text-lg font-semibold">Mis archivos sellados</h2>
            <p className="mt-1 text-sm text-slate-600">
              {address ? shortAddress(address) : ""} · {items.length} registro
              {items.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-600 ring-1 ring-slate-200 transition hover:text-slate-900 disabled:opacity-60"
            >
              <Icon
                name="refresh"
                className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"}
              />
              Actualizar
            </button>
            <button
              type="button"
              onClick={onGoVerify}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Icon name="shield" className="h-4 w-4" />
              Sellar otro archivo
            </button>
          </div>
        </div>
        {isError ? (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
            No pudimos leer el historial en el explorador de Fuji. Mostramos lo
            guardado en este navegador; puedes reintentar con “Actualizar”.
          </p>
        ) : null}
      </section>

      {isPending ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="animate-pulse rounded-2xl bg-white p-4 ring-1 ring-slate-200"
            >
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-1/3 rounded bg-slate-100" />
              <div className="mt-3 h-7 w-1/2 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <section className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Icon name="file" className="h-6 w-6" />
          </span>
          <h3 className="mt-3 font-semibold">Todavía no tienes sellos</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">
            Calcula la huella de un archivo y regístrala en Fuji para que
            aparezca aquí con su fecha y transacción.
          </p>
          <button
            type="button"
            onClick={onGoVerify}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <Icon name="upload" className="h-4 w-4" />
            Sellar mi primer archivo
          </button>
        </section>
      ) : (
        <div className="grid gap-3">
          {items.map((item) => (
            <article
              key={`${item.fingerprint}-${item.txHash ?? "local"}`}
              className="fade-up rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">
                    {item.title || "(sin título)"}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDate(item.registeredAt)}
                    {item.blockNumber ? ` · bloque ${item.blockNumber}` : ""}
                  </p>
                </div>
                {item.source === "local" ? (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                    Guardado en este navegador
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
                    En la blockchain
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <code className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                  {shortHash(item.fingerprint)}
                </code>
                <button
                  type="button"
                  onClick={() => copy(item.fingerprint)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Icon
                    name={copied === item.fingerprint ? "check" : "copy"}
                    className="h-3.5 w-3.5"
                  />
                  {copied === item.fingerprint ? "Copiada" : "Copiar"}
                </button>
                {item.txHash ? (
                  <a
                    href={`${SNOWTRACE_URL}/tx/${item.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Icon name="external" className="h-3.5 w-3.5" />
                    Ver transacción
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => onVerify(item.fingerprint)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100"
                >
                  <Icon name="search" className="h-3.5 w-3.5" />
                  Verificar contra un archivo
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}