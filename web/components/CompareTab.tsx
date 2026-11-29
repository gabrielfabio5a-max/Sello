"use client";

import { useMemo, useRef, useState } from "react";
import { computeDiff, type DiffPart } from "@/lib/diff";
import { formatBytes, formatPercent } from "@/lib/format";
import { sha256Hex } from "@/lib/hash";
import { extractPdfText } from "@/lib/pdf";
import { Dropzone } from "./Dropzone";
import { Icon } from "./icons";

type SlotKey = "base" | "suspect";

type Slot = {
  name: string;
  size: number;
  hash: `0x${string}`;
  text: string | null;
  note: string | null;
};

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "json",
  "csv",
  "tsv",
  "log",
  "html",
  "htm",
  "xml",
  "yml",
  "yaml",
  "js",
  "ts",
  "jsx",
  "tsx",
  "css",
  "sol",
]);

function extension(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function isPlainText(file: File): boolean {
  return file.type.startsWith("text/") || TEXT_EXTENSIONS.has(extension(file.name));
}

function isPdf(file: File): boolean {
  return file.type === "application/pdf" || extension(file.name) === "pdf";
}

function similarityLabel(value: number): string {
  if (value >= 0.9995) return "Prácticamente idéntico: revisa el detalle marcado.";
  if (value >= 0.95) return "Casi idéntico: hay cambios puntuales señalados abajo.";
  if (value >= 0.8) return "Contenido parecido con cambios relevantes.";
  return "Contenido notablemente distinto.";
}

function renderParts(parts: DiffPart[]) {
  const limit = 9000;
  const visible: DiffPart[] = [];
  let total = 0;
  let truncated = false;

  for (const part of parts) {
    const remaining = limit - total;
    if (remaining <= 0) {
      truncated = true;
      break;
    }
    visible.push(
      part.text.length <= remaining
        ? part
        : { op: part.op, text: part.text.slice(0, remaining) },
    );
    total += Math.min(part.text.length, remaining);
    if (part.text.length > remaining) {
      truncated = true;
      break;
    }
  }

  return (
    <>
      {visible.map((part, index) =>
        part.op === 0 ? (
          <span key={index} className="text-slate-300">
            {part.text}
          </span>
        ) : part.op === 1 ? (
          <span key={index} className="rounded-sm bg-emerald-500/20 text-emerald-300">
            {part.text}
          </span>
        ) : (
          <span
            key={index}
            className="rounded-sm bg-red-500/25 text-red-300 line-through decoration-red-400/70"
          >
            {part.text}
          </span>
        ),
      )}
      {truncated ? (
        <span className="text-amber-300">
          {"\n… comparación recortada por tamaño para mantener la vista rápida"}
        </span>
      ) : null}
    </>
  );
}

export function CompareTab() {
  const [base, setBase] = useState<Slot | null>(null);
  const [suspect, setSuspect] = useState<Slot | null>(null);
  const [busy, setBusy] = useState<SlotKey | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const requestId = useRef(0);

  async function load(slot: SlotKey, file: File) {
    const id = ++requestId.current;
    setBusy(slot);
    setReadError(null);
    if (slot === "base") setBase(null);
    else setSuspect(null);

    try {
      const buffer = await file.arrayBuffer();
      const hash = await sha256Hex(buffer);

      let text: string | null = null;
      let note: string | null = null;
      if (isPlainText(file)) {
        text = await file.text();
      } else if (isPdf(file)) {
        try {
          text = await extractPdfText(file);
          if (!text) {
            note = "El PDF no tiene texto seleccionable (¿es un escaneo?).";
            text = null;
          }
        } catch {
          note = "No pudimos extraer el texto de este PDF.";
        }
      } else {
        note =
          "Este formato no se puede comparar como texto. Usa .txt, .md, .json, .csv o .pdf.";
      }

      if (requestId.current !== id) return;
      const value: Slot = { name: file.name, size: file.size, hash, text, note };
      if (slot === "base") setBase(value);
      else setSuspect(value);
    } catch {
      if (requestId.current === id) {
        setReadError("No pudimos leer el archivo. Intenta de nuevo.");
      }
    } finally {
      if (requestId.current === id) setBusy(null);
    }
  }

  const comparison = useMemo(() => {
    if (!base || !suspect) return null;
    if (base.hash === suspect.hash) {
      return { kind: "identical" as const, diff: null };
    }
    if (base.text === null || suspect.text === null) {
      return { kind: "not-comparable" as const, diff: null };
    }
    return { kind: "diff" as const, diff: computeDiff(base.text, suspect.text) };
  }, [base, suspect]);

  return (
    <div className="grid gap-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
          Comparar / Detectar cambios
        </p>
        <h2 className="mt-1 text-lg font-semibold">
          Original contra sospechoso, lado a lado
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          La comparación se hace íntegramente en tu navegador: los archivos nunca
          salen de tu equipo. Ideal para detectar una fecha, cifra o párrafo
          alterado.
        </p>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">
              Archivo original (base)
            </p>
            <Dropzone
              title="Arrastra el original"
              hint=".txt, .md, .json, .csv o .pdf"
              fileName={base?.name ?? null}
              meta={base ? formatBytes(base.size) : null}
              busy={busy === "base"}
              busyLabel="Calculando huella y leyendo texto…"
              onFile={(file) => {
                void load("base", file);
              }}
              onClear={
                base
                  ? () => {
                      requestId.current++;
                      setBase(null);
                      setBusy(null);
                    }
                  : undefined
              }
            />
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">
              Archivo sospechoso o modificado
            </p>
            <Dropzone
              title="Arrastra el sospechoso"
              hint=".txt, .md, .json, .csv o .pdf"
              tone="danger"
              fileName={suspect?.name ?? null}
              meta={suspect ? formatBytes(suspect.size) : null}
              busy={busy === "suspect"}
              busyLabel="Calculando huella y leyendo texto…"
              onFile={(file) => {
                void load("suspect", file);
              }}
              onClear={
                suspect
                  ? () => {
                      requestId.current++;
                      setSuspect(null);
                      setBusy(null);
                    }
                  : undefined
              }
            />
          </div>
        </div>

        {readError ? (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800 ring-1 ring-red-200">
            {readError}
          </p>
        ) : null}

        {base?.note || suspect?.note ? (
          <div className="mt-3 space-y-1">
            {base?.note ? (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
                Original: {base.note}
              </p>
            ) : null}
            {suspect?.note ? (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
                Sospechoso: {suspect.note}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {comparison?.kind === "identical" && base && suspect ? (
        <section className="fade-up rounded-2xl bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm ring-1 ring-emerald-200">
          <div className="flex items-center gap-2 text-emerald-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Icon name="check" className="h-4 w-4" />
            </span>
            <p className="text-sm font-semibold uppercase tracking-wide">
              Sin cambios
            </p>
          </div>
          <h3 className="mt-3 text-lg font-semibold">
            Los dos archivos son idénticos byte a byte
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Sus huellas SHA-256 coinciden, así que no hay ninguna alteración
            detectable.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
              <p className="text-xs text-slate-500">Original</p>
              <p className="break-all font-mono text-xs text-slate-800">
                {base.hash}
              </p>
            </div>
            <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
              <p className="text-xs text-slate-500">Sospechoso</p>
              <p className="break-all font-mono text-xs text-slate-800">
                {suspect.hash}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {comparison?.kind === "not-comparable" && base && suspect ? (
        <section className="fade-up rounded-2xl bg-amber-50 p-5 shadow-sm ring-1 ring-amber-200">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-amber-900">
            <Icon name="alert" className="h-5 w-5" />
            Las huellas difieren, pero no se puede comparar el texto
          </h3>
          <p className="mt-2 text-sm text-amber-900/90">
            Uno de los archivos no expone texto legible (formato binario o PDF
            sin texto). Igual puedes confirmar que son distintos: estas son sus
            huellas.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-amber-200">
              <p className="text-xs text-slate-500">Original</p>
              <p className="break-all font-mono text-xs text-slate-800">
                {base.hash}
              </p>
            </div>
            <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-amber-200">
              <p className="text-xs text-slate-500">Sospechoso</p>
              <p className="break-all font-mono text-xs text-slate-800">
                {suspect.hash}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {comparison?.kind === "diff" && comparison.diff && base && suspect ? (
        <>
          <section className="fade-up rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Similitud del texto
                </p>
                <p className="mt-1 text-4xl font-bold tracking-tight">
                  {formatPercent(comparison.diff.similarity)}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {similarityLabel(comparison.diff.similarity)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-medium">
                <span className="rounded-full bg-red-50 px-3 py-1 text-red-700 ring-1 ring-red-200">
                  {comparison.diff.changes}{" "}
                  {comparison.diff.changes === 1
                    ? "modificación detectada"
                    : "modificaciones detectadas"}
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200">
                  +{comparison.diff.addedChars} añadidos
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 ring-1 ring-slate-200">
                  −{comparison.diff.removedChars} eliminados
                </span>
              </div>
            </div>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500"
                style={{ width: `${Math.max(2, comparison.diff.similarity * 100)}%` }}
              />
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                <p className="text-xs text-slate-500">
                  Original · {base.name} · {formatBytes(base.size)}
                </p>
                <p className="break-all font-mono text-xs text-slate-700">
                  {base.hash}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                <p className="text-xs text-slate-500">
                  Sospechoso · {suspect.name} · {formatBytes(suspect.size)}
                </p>
                <p className="break-all font-mono text-xs text-slate-700">
                  {suspect.hash}
                </p>
              </div>
            </div>
          </section>

          <section className="fade-up overflow-hidden rounded-2xl bg-slate-900 text-slate-100 shadow-sm ring-1 ring-slate-800">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
              <p className="text-sm font-medium">
                Comparación línea a línea (original → sospechoso)
              </p>
              <div className="flex gap-2 text-xs">
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                  Añadido
                </span>
                <span className="rounded bg-red-500/15 px-2 py-0.5 text-red-300">
                  Eliminado / alterado
                </span>
              </div>
            </header>
            <pre className="max-h-[65vh] overflow-auto whitespace-pre-wrap break-words px-4 py-3 font-mono text-[13px] leading-relaxed">
              {renderParts(comparison.diff.parts)}
            </pre>
          </section>
        </>
      ) : null}
    </div>
  );
}