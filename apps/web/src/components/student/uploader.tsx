"use client";

/* SH-07 File uploader: drag and drop or pick, progress, type and size limits, remove, retry.
   Real uploads go straight to storage with a pre-signed URL from the API. */

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, CloseIcon, FileIcon, UploadIcon } from "../icons";

export type UpFile = { id: number; name: string; size: number; progress: number; error?: string };

const fmtSize = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export function Uploader({
  label,
  accept,
  maxMb,
  max = 5,
  value,
  onChange,
  disabled,
}: {
  label: string;
  accept: string[]; // extensions, e.g. ["pdf", "zip"]
  maxMb: number;
  max?: number;
  value: UpFile[];
  onChange: (f: UpFile[]) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState<string>();
  const files = useRef(value);
  useEffect(() => {
    files.current = value;
  });

  // simulated upload progress
  useEffect(() => {
    if (!value.some((f) => f.progress < 100 && !f.error)) return;
    const t = setInterval(() => {
      onChange(files.current.map((f) => (f.error || f.progress >= 100 ? f : f.name.toLowerCase().includes("fail") && f.progress > 40 ? { ...f, error: "Upload failed. Check your connection." } : { ...f, progress: Math.min(100, f.progress + 18) })));
    }, 220);
    return () => clearInterval(t);
  }, [value, onChange]);

  const add = (list: FileList | null) => {
    if (!list) return;
    setMsg(undefined);
    const next: UpFile[] = [];
    for (const f of Array.from(list)) {
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
      if (!accept.includes(ext)) setMsg(`${f.name}: only ${accept.join(", ").toUpperCase()} files`);
      else if (f.size > maxMb * 1024 * 1024) setMsg(`${f.name} is over ${maxMb} MB`);
      else next.push({ id: Date.now() + Math.random(), name: f.name, size: f.size, progress: 0 });
    }
    onChange([...value, ...next].slice(0, max));
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!disabled) add(e.dataTransfer.files);
        }}
        className={`flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-[22px] border-[1.5px] border-dashed p-4 text-center transition-colors ${
          disabled ? "cursor-not-allowed opacity-50" : over ? "border-brand bg-brand-soft" : "border-ink/20 bg-white/60 hover:border-brand hover:bg-white"
        }`}
      >
        <motion.span animate={over ? { y: -6, scale: 1.1 } : { y: 0, scale: 1 }} className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand-deep">
          <UploadIcon width={20} height={20} />
        </motion.span>
        <span className="mt-2 text-sm font-bold">
          Drop files here or <span className="text-brand-deep underline underline-offset-2">browse</span>
        </span>
        <span className="text-xs text-muted">
          {accept.join(", ").toUpperCase()} · up to {maxMb} MB each · max {max}
        </span>
        <input
          ref={input}
          id={id}
          type="file"
          multiple={max > 1}
          disabled={disabled}
          accept={accept.map((a) => `.${a}`).join(",")}
          className="sr-only"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {msg && (
        <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
          {msg}
        </p>
      )}
      <ul className="mt-2 space-y-2">
        <AnimatePresence initial={false}>
          {value.map((f) => (
            <motion.li key={f.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className={`flex items-center gap-3 rounded-2xl border-[1.5px] bg-white p-2 pl-3 ${f.error ? "border-danger/40" : "border-line"}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${f.progress >= 100 ? "bg-mint/50" : "bg-ink/5"}`}>
                  {f.progress >= 100 ? <CheckIcon width={16} height={16} strokeWidth={3} /> : <FileIcon width={16} height={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{f.name}</p>
                  {f.error ? (
                    <p className="text-xs font-medium text-danger">{f.error}</p>
                  ) : f.progress < 100 ? (
                    <div className="mt-1 h-1.5 overflow-hidden rounded-pill bg-ink/8" role="progressbar" aria-valuenow={f.progress} aria-label={`Uploading ${f.name}`}>
                      <motion.div className="h-full bg-brand" animate={{ width: `${f.progress}%` }} />
                    </div>
                  ) : (
                    <p className="text-xs text-muted">{fmtSize(f.size)}</p>
                  )}
                </div>
                {f.error && (
                  <button type="button" onClick={() => onChange(value.map((x) => (x.id === f.id ? { ...x, error: undefined, progress: 0, name: x.name.replace(/fail/i, "file") } : x)))} className="min-h-9 rounded-pill px-3 text-xs font-bold text-brand-deep hover:bg-brand-soft">
                    Retry
                  </button>
                )}
                {!disabled && (
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(value.filter((x) => x.id !== f.id))} className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
                    <CloseIcon width={15} height={15} />
                  </button>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

export const uploadsDone = (f: UpFile[]) => f.every((x) => x.progress >= 100 && !x.error);
