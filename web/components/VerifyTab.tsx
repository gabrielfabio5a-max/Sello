"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useChainId,
  useConnection,
  useConnect,
  useConnectors,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { zeroAddress } from "viem";
import { avalancheFuji } from "wagmi/chains";
import {
  CONTRACT_ADDRESS,
  FUJI_CHAIN_ID,
  SNOWTRACE_URL,
  selloRegistryAbi,
} from "@/lib/contract";
import { errorMessage, formatBytes, formatDate, shortHash } from "@/lib/format";
import { sha256Hex } from "@/lib/hash";
import { saveLocalRecord } from "@/lib/local-records";
import { saveVaultEntry } from "@/lib/vault";
import type { SelloRecord } from "@/lib/types";
import { Dropzone } from "./Dropzone";
import { Icon } from "./icons";

type Picked = { name: string; size: number; hash: `0x${string}`; file: File };

const contractConfigured =
  CONTRACT_ADDRESS.toLowerCase() !== zeroAddress.toLowerCase();

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200 transition hover:text-slate-900"
    >
      <Icon name={copied ? "check" : "copy"} className="h-3.5 w-3.5" />
      {copied ? "Copiada" : "Copiar"}
    </button>
  );
}

function VerifyPanel({
  fingerprint,
  file,
  onRegistered,
}: {
  fingerprint: `0x${string}`;
  file: File | null;
  onRegistered: () => void;
}) {
  const { address, isConnected } = useConnection();
  const chainId = useChainId();
  const onFuji = chainId === FUJI_CHAIN_ID;
  const connectors = useConnectors();
  const { connect, isPending: isConnecting } = useConnect();

  const { data, isPending, isError, refetch } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: selloRegistryAbi,
    functionName: "verifyFingerprint",
    args: [fingerprint],
    query: { enabled: contractConfigured },
  });

  const registered = data?.[0] ?? false;
  const registeredBy = data?.[1];
  const registeredAt = data?.[2];
  const recordTitle = data?.[3];

  const [vaulted, setVaulted] = useState(false);

  useEffect(() => {
    if (!registered || !file) return;
    let active = true;
    void saveVaultEntry(fingerprint, file)
      .then(() => {
        if (active) setVaulted(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [registered, file, fingerprint]);

  const [titleInput, setTitleInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const handledTx = useRef<string | null>(null);

  const { writeContractAsync } = useWriteContract();
  const { status: txStatus } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: Boolean(txHash) },
  });

  useEffect(() => {
    if (txStatus !== "success" || !txHash || handledTx.current === txHash) return;
    handledTx.current = txHash;
    if (address) {
      saveLocalRecord({
        fingerprint,
        title: titleInput.trim() || "(sin título)",
        registeredBy: address,
        registeredAt: Math.floor(Date.now() / 1000),
        txHash,
        source: "local",
      });
    }
    void refetch();
    onRegistered();
  }, [txStatus, txHash, address, fingerprint, titleInput, refetch, onRegistered]);

  const txLookup = useQuery({
    queryKey: ["registro-tx", fingerprint],
    queryFn: async () => {
      const response = await fetch(`/api/sellos?fingerprint=${fingerprint}`);
      if (!response.ok) throw new Error("No se pudo consultar el historial");
      return (await response.json()) as { items: SelloRecord[] };
    },
    enabled: registered && !txHash && contractConfigured,
    staleTime: 120_000,
    retry: false,
  });
  const chainTx = txHash ?? txLookup.data?.items[0]?.txHash;

  async function register() {
    setBusy(true);
    setWriteError(null);
    try {
      const hash = await writeContractAsync({
        address: CONTRACT_ADDRESS,
        abi: selloRegistryAbi,
        functionName: "registerFingerprint",
        args: [fingerprint, titleInput.trim()],
        chainId: avalancheFuji.id,
      });
      setTxHash(hash);
    } catch (error) {
      setWriteError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (!contractConfigured) {
    return (
      <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
        Falta configurar la dirección del contrato en este despliegue.
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-4 w-40 rounded bg-slate-200" />
        <div className="h-8 w-64 rounded bg-slate-200" />
        <div className="h-3 w-52 rounded bg-slate-100" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
        <p className="flex items-center gap-2 font-medium">
          <Icon name="alert" className="h-4 w-4" />
          No pudimos consultar el contrato en Fuji.
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (registered) {
    const isMine =
      address && registeredBy && address.toLowerCase() === registeredBy.toLowerCase();
    return (
      <div className="fade-up rounded-2xl bg-gradient-to-br from-emerald-50 to-white p-5 ring-1 ring-emerald-200">
        <div className="flex items-center gap-2 text-emerald-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Icon name="check" className="h-4 w-4" />
          </span>
          <p className="text-sm font-semibold uppercase tracking-wide">
            Huella registrada
          </p>
        </div>
        <h3 className="mt-3 text-xl font-semibold text-slate-900">
          {recordTitle || "(sin título)"}
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Este archivo coincide con una huella sellada en el contrato: no ha
          cambiado desde su registro.
        </p>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Registrada por</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-800">
              {registeredBy
                ? `${registeredBy.slice(0, 8)}…${registeredBy.slice(-6)}`
                : "—"}
              {isMine ? (
                <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  tú
                </span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Fecha</dt>
            <dd className="mt-0.5 text-slate-800">
              {registeredAt ? formatDate(Number(registeredAt)) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Huella</dt>
            <dd className="mt-0.5 flex items-center gap-2">
              <span className="font-mono text-xs text-slate-800">
                {shortHash(fingerprint)}
              </span>
              <CopyButton value={fingerprint} />
            </dd>
          </div>
        </dl>
        {chainTx ? (
          <a
            href={`${SNOWTRACE_URL}/tx/${chainTx}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-900"
          >
            Ver transacción del registro
            <Icon name="external" className="h-4 w-4" />
          </a>
        ) : null}
        {vaulted ? (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-medium text-emerald-800">
            <Icon name="check" className="h-3.5 w-3.5" />
            Copia guardada en este navegador · ábrela desde “Mi perfil”
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="fade-up rounded-2xl bg-gradient-to-br from-amber-50 to-white p-5 ring-1 ring-amber-200">
      <div className="flex items-center gap-2 text-amber-700">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white">
          <Icon name="alert" className="h-4 w-4" />
        </span>
        <p className="text-sm font-semibold uppercase tracking-wide">
          Huella no registrada
        </p>
      </div>
      <p className="mt-3 text-sm text-slate-700">
        Nadie selló esta huella en el contrato. Puede ser un archivo que nunca
        fue registrado, o una versión alterada del original.
      </p>

      {isConnected && onFuji ? (
        <form
          className="mt-4 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void register();
          }}
        >
          <label
            htmlFor="titulo-registro"
            className="block text-xs font-medium text-amber-900"
          >
            Título para identificarlo (queda público on-chain)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="titulo-registro"
              value={titleInput}
              onChange={(event) => setTitleInput(event.target.value)}
              placeholder="p. ej. Noticia original del 25 de noviembre"
              maxLength={120}
              className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400 focus:ring-2"
            />
            <button
              type="submit"
              disabled={busy || !titleInput.trim()}
              className="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Confirma en tu wallet…" : "Sellar huella"}
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Sellas la huella SHA-256, no el archivo: tu contenido nunca sale de tu
            navegador.
          </p>
        </form>
      ) : isConnected ? (
        <p className="mt-4 rounded-xl bg-white px-3 py-2 text-sm text-slate-700 ring-1 ring-amber-200">
          Cambia tu wallet a Avalanche Fuji para poder sellar esta huella.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const connector = connectors[0];
              if (connector) connect({ connector });
            }}
            disabled={isConnecting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            <Icon name="wallet" className="h-4 w-4" />
            {isConnecting ? "Conectando…" : "Conectar wallet para sellar"}
          </button>
          <span className="text-xs text-slate-500">
            Verificar es gratis; sellar requiere firmar con tu wallet.
          </span>
        </div>
      )}

      {writeError ? (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800 ring-1 ring-red-200">
          {writeError.includes("AlreadyRegistered")
            ? "Otra persona registró esta huella justo antes que tú. Recarga la verificación para ver el registro existente."
            : writeError}
        </p>
      ) : null}

      {txHash ? (
        <div className="mt-3 rounded-xl bg-white px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-200">
          {txStatus === "success"
            ? "Registro confirmado on-chain. Actualizando…"
            : "Transacción enviada, esperando confirmación…"}{" "}
          <a
            href={`${SNOWTRACE_URL}/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-slate-900 underline-offset-2 hover:underline"
          >
            Ver en Snowtrace
          </a>
        </div>
      ) : null}
    </div>
  );
}

export function VerifyTab({
  prefill,
  onClearPrefill,
  onRegistered,
}: {
  prefill: { fingerprint: `0x${string}` } | null;
  onClearPrefill: () => void;
  onRegistered: () => void;
}) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [hashing, setHashing] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const requestId = useRef(0);

  async function handleFile(file: File) {
    const id = ++requestId.current;
    setHashing(true);
    setReadError(null);
    setPicked(null);
    onClearPrefill();
    try {
      const hash = await sha256Hex(await file.arrayBuffer());
      if (requestId.current !== id) return;
      setPicked({ name: file.name, size: file.size, hash, file });
    } catch {
      if (requestId.current === id) {
        setReadError("No pudimos leer el archivo. Intenta de nuevo.");
      }
    } finally {
      if (requestId.current === id) setHashing(false);
    }
  }

  const fingerprint = picked?.hash ?? prefill?.fingerprint ?? null;
  const origin = picked
    ? "Calculada desde el archivo, en tu navegador"
    : prefill
      ? "Huella precargada desde tu perfil"
      : null;

  return (
    <div className="grid gap-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
          Verificar o sellar
        </p>
        <h2 className="mt-1 text-lg font-semibold">Huella SHA-256 de tu archivo</h2>
        <p className="mt-1 text-sm text-slate-600">
          Arrastra el archivo que quieres comprobar. Se lee solo en tu navegador:
          nada se sube a un servidor.
        </p>

        <div className="mt-4">
          <Dropzone
            title="Arrastra tu archivo o haz clic para elegirlo"
            hint="Cualquier formato: .txt, .md, .json, .csv, .pdf, imágenes, videos…"
            fileName={picked?.name ?? null}
            meta={picked ? formatBytes(picked.size) : null}
            busy={hashing}
            busyLabel="Calculando huella SHA-256…"
            onFile={(file) => {
              void handleFile(file);
            }}
            onClear={
              picked
                ? () => {
                    requestId.current++;
                    setPicked(null);
                    setHashing(false);
                    setReadError(null);
                  }
                : undefined
            }
          />
        </div>

        {readError ? (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800 ring-1 ring-red-200">
            {readError}
          </p>
        ) : null}

        {fingerprint ? (
          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Huella SHA-256 {origin ? `· ${origin}` : ""}
              </p>
              <CopyButton value={fingerprint} />
            </div>
            <p className="mt-1 break-all font-mono text-[13px] text-slate-800">
              {fingerprint}
            </p>
            {picked ? (
              <p className="mt-1 text-xs text-slate-500">
                {picked.name} · {formatBytes(picked.size)}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {fingerprint ? (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
            Resultado
          </p>
          <h2 className="mb-4 mt-1 text-lg font-semibold">
            ¿Está en el registro de Avalanche Fuji?
          </h2>
          <VerifyPanel
            key={fingerprint}
            fingerprint={fingerprint}
            file={picked?.file ?? null}
            onRegistered={onRegistered}
          />
        </section>
      ) : null}
    </div>
  );
}