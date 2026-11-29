"use client";

import { useCallback, useState } from "react";
import { useReadContract } from "wagmi";
import {
  CONTRACT_ADDRESS,
  FUJI_CHAIN_ID,
  SNOWTRACE_URL,
  selloRegistryAbi,
} from "@/lib/contract";
import { WalletBar } from "@/components/WalletBar";
import { VerifyTab } from "@/components/VerifyTab";
import { CompareTab } from "@/components/CompareTab";
import { ProfileTab } from "@/components/ProfileTab";
import { Icon, type IconName } from "@/components/icons";

type TabId = "verify" | "compare" | "profile";

const TABS: { id: TabId; label: string; hint: string; icon: IconName }[] = [
  {
    id: "verify",
    label: "Verificar / Sellar",
    hint: "Huella SHA-256 y registro",
    icon: "shield",
  },
  {
    id: "compare",
    label: "Detectar cambios",
    hint: "Diff y similitud en tu navegador",
    icon: "compare",
  },
  {
    id: "profile",
    label: "Mi perfil",
    hint: "Tus archivos en la bóveda",
    icon: "user",
  },
];

export default function Page() {
  const [tab, setTab] = useState<TabId>("verify");
  const [prefill, setPrefill] = useState<{ fingerprint: `0x${string}` } | null>(
    null,
  );

  const { data: total, refetch: refetchTotal } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: selloRegistryAbi,
    functionName: "totalFingerprints",
  });

  const handleRegistered = useCallback(() => {
    void refetchTotal();
  }, [refetchTotal]);

  const handleVerify = useCallback((fingerprint: `0x${string}`) => {
    setPrefill({ fingerprint });
    setTab("verify");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <WalletBar />

      <section>
        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Avalanche Fuji · Chain {FUJI_CHAIN_ID} · testnet
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
          Sello<span className="text-red-600">.</span>
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Sella la huella de tus noticias, documentos o videos y detecta
          alteraciones en segundos. Todo se calcula en tu navegador; la prueba
          queda en la blockchain.
        </p>
      </section>

      <nav
        role="tablist"
        aria-label="Secciones de Sello"
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  active
                    ? "bg-white/10 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                <Icon name={item.icon} className="h-4.5 w-4.5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{item.label}</span>
                <span
                  className={`block text-xs ${
                    active ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {item.hint}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div role="tabpanel" className="flex-1">
        {tab === "verify" ? (
          <VerifyTab
            prefill={prefill}
            onClearPrefill={() => setPrefill(null)}
            onRegistered={handleRegistered}
          />
        ) : null}
        {tab === "compare" ? <CompareTab /> : null}
        {tab === "profile" ? (
          <ProfileTab
            onVerify={handleVerify}
            onGoVerify={() => setTab("verify")}
          />
        ) : null}
      </div>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
        <p>
          Huellas registradas en el contrato:{" "}
          <span className="font-semibold text-slate-700">
            {total !== undefined ? String(total) : "…"}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`${SNOWTRACE_URL}/address/${CONTRACT_ADDRESS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-slate-800"
          >
            Contrato en Snowtrace
            <Icon name="external" className="h-3.5 w-3.5" />
          </a>
          <span className="hidden sm:inline">Código verificado · solc 0.8.34</span>
        </div>
      </footer>
    </main>
  );
}