"use client";

import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Icon } from "./icons";

type DropzoneProps = {
  title: string;
  hint: string;
  accept?: string;
  fileName: string | null;
  meta?: string | null;
  busy?: boolean;
  busyLabel?: string;
  tone?: "default" | "danger";
  onFile: (file: File) => void;
  onClear?: () => void;
};

export function Dropzone({
  title,
  hint,
  accept,
  fileName,
  meta,
  busy = false,
  busyLabel = "Procesando…",
  tone = "default",
  onFile,
  onClear,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function pick(file: File | null | undefined) {
    if (file) onFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files?.[0]);
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  }

  const frame = dragging
    ? tone === "danger"
      ? "border-amber-500 bg-amber-50/70"
      : "border-red-500 bg-red-50/60"
    : "border-slate-300 bg-slate-50/60 hover:border-red-400 hover:bg-white";

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border-2 border-dashed p-5 transition ${frame}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          pick(file);
        }}
      />

      {fileName ? (
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-red-600 ring-1 ring-slate-200">
            <Icon name="file" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">{fileName}</p>
            <p className="text-xs text-slate-500">{meta ?? "Archivo cargado"}</p>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900"
          >
            Cambiar
          </button>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              aria-label="Quitar archivo"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={handleKey}
          className="flex cursor-pointer items-center gap-3 text-left"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-slate-500 ring-1 ring-slate-200">
            <Icon name="upload" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-800">{title}</p>
            <p className="text-xs text-slate-500">{hint}</p>
          </div>
        </div>
      )}

      {busy ? (
        <div className="mt-4">
          <div className="progress-indeterminate relative h-1.5 overflow-hidden rounded-full bg-slate-200" />
          <p className="mt-2 text-xs text-slate-500">{busyLabel}</p>
        </div>
      ) : null}
    </div>
  );
}