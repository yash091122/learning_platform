"use client";

/* Shared admin pieces: staff role, audit log, confirm dialogs, stat tiles and a table that stacks on mobile.
   The role check here only hides screens; the API refuses anything the role cannot do. */

import Link from "next/link";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { auditSeed, ROLE_PERMS, STAFF_ACCOUNTS, type AuditEntry, type Perm, type StaffRole } from "@/lib/admin";
import { download } from "@/lib/checkout";
import { DEMO } from "@/lib/mock-auth";
import { useNow, useStored } from "@/lib/use-now";
import { LockIcon } from "../icons";
import { Button, ButtonLink, Dialog, Field, PasswordField, TextArea } from "../kit";
import { Counter } from "../motion";
import { Chip, type ChipTone } from "../student/kit";
import { Glass } from "../glass";

/* ───────── staff ───────── */
export const STAFF_KEY = "admin-staff";
export function useStaff() {
  const [email, , ready] = useStored<string>(STAFF_KEY, "admin@demo.in");
  const s = STAFF_ACCOUNTS[email] ?? STAFF_ACCOUNTS["admin@demo.in"];
  const role: StaffRole = s.role;
  return { ...s, email, role, ready, can: (p: Perm) => ROLE_PERMS[role].includes(p) };
}

export function Guard({ perm, children }: { perm: Perm; children: ReactNode }) {
  const staff = useStaff();
  if (!staff.ready) return <div className="skeleton h-80 rounded-card" aria-busy="true" aria-label="Loading" />;
  if (staff.can(perm)) return <>{children}</>;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="wob relative mx-auto mt-10 max-w-md rounded-card p-8 text-center">
      <Glass most={32} />
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ink text-white">
        <LockIcon width={22} height={22} />
      </span>
      <h1 className="mt-4 text-2xl font-extrabold">Not in your role</h1>
      <p className="mt-2 text-muted">Your role does not include this page. Ask the owner if you need access.</p>
      <ButtonLink href="/admin" variant="dark" className="mt-5">
        Back to dashboard
      </ButtonLink>
    </motion.div>
  );
}

/* ───────── audit log ───────── */
type NewEntry = Omit<AuditEntry, "id" | "minsAgo" | "ip" | "who">;
export type LiveEntry = AuditEntry & { at?: number };
export function useAudit() {
  const staff = useStaff();
  const [added, setAdded] = useStored<LiveEntry[]>("admin-audit", []);
  return {
    entries: [...added, ...auditSeed] as LiveEntry[],
    log: (e: NewEntry) => setAdded((p) => [{ ...e, id: `n${Date.now()}`, who: staff.name, ip: "this device", minsAgo: 0, at: Date.now() }, ...p]),
  };
}

/* Overrides on top of mock rows, kept locally until the API exists */
export function usePatches<T extends { id: string }>(key: string, base: T[]) {
  const [state, setState, ready] = useStored<{ patch: Record<string, Partial<T>>; added: T[] }>(key, { patch: {}, added: [] });
  const list = [...state.added, ...base].map((r) => (state.patch[r.id] ? { ...r, ...state.patch[r.id] } : r));
  return {
    list,
    ready,
    patch: (id: string, p: Partial<T>) => setState((s) => ({ ...s, patch: { ...s.patch, [id]: { ...s.patch[id], ...p } } })),
    add: (row: T) => setState((s) => ({ ...s, added: [row, ...s.added] })),
  };
}

/* ───────── confirm with reason, password or typed name ───────── */
export function Confirm({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  danger,
  reason,
  password,
  typed,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  reason?: string; // label for a required reason
  password?: boolean; // sensitive: ask for the password again
  typed?: string; // strong confirm: type this text
  onConfirm: (reason: string) => void | false; // return false to keep the dialog open
  children?: ReactNode;
}) {
  const [why, setWhy] = useState("");
  const [pw, setPw] = useState("");
  const [text, setText] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});
  const reset = () => (setWhy(""), setPw(""), setText(""), setErr({}));
  const go = () => {
    const e: Record<string, string> = {};
    if (reason && why.trim().length < 5) e.why = "Add a short reason (5 characters or more)";
    if (password && pw !== DEMO.password) e.pw = pw ? "That password is not right" : "Enter your password";
    if (typed && text.trim() !== typed) e.text = `Type ${typed} exactly`;
    setErr(e);
    if (Object.keys(e).length) return;
    if (onConfirm(why.trim()) === false) return;
    reset();
    onClose();
  };
  return (
    <Dialog open={open} onClose={() => (reset(), onClose())} title={title}>
      {body && <div className="text-muted">{body}</div>}
      {children}
      <div className="mt-4 space-y-3">
        {reason && <TextArea label={reason} rows={3} autoFocus value={why} onChange={(e) => (setWhy(e.target.value), setErr({}))} error={err.why} />}
        {typed && <Field label={`Type "${typed}" to confirm`} autoComplete="off" value={text} onChange={(e) => (setText(e.target.value), setErr({}))} error={err.text} />}
        {password && <PasswordField label="Your password" autoComplete="current-password" value={pw} onChange={(e) => (setPw(e.target.value), setErr({}))} error={err.pw} hint="Needed for sensitive changes" />}
      </div>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={() => (reset(), onClose())}>
          Cancel
        </Button>
        <Button variant="dark" className={danger ? "!bg-danger" : ""} onClick={go}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}

/* ───────── stat tile ───────── */
const TILE: Record<string, string> = {
  white: "wob relative",
  peach: "border-[1.5px] border-brand-deep bg-brand",
  violet: "wob relative",
  mint: "wob relative",
  butter: "border-[1.5px] border-warning/50 bg-butter/50",
  blush: "border-[1.5px] border-danger/30 bg-blush/60",
  dark: "border-[1.5px] border-ink bg-ink text-white",
};
export function StatTile({ label, value, money, suffix, sub, href, tone = "white", i = 0 }: { label: string; value: number; money?: boolean; suffix?: string; sub?: ReactNode; href?: string; tone?: keyof typeof TILE; i?: number }) {
  const inner = (
    <>
      {TILE[tone].startsWith("wob") && <Glass most={28} />}
      <p className={`text-sm font-semibold ${tone === "dark" ? "text-white/70" : "text-ink/70"}`}>{label}</p>
      <p className="mt-1 text-[clamp(1.5rem,3.2vw,2.1rem)] font-extrabold leading-tight tracking-tight">
        {money && "₹"}
        <Counter value={money ? Math.round(value / 100) : value} grouped />
        {suffix}
      </p>
      {sub && <p className={`mt-0.5 text-xs ${tone === "dark" ? "text-white/60" : "text-muted"}`}>{sub}</p>}
    </>
  );
  const cls = `block h-full min-w-0 rounded-[28px] p-4 sm:p-5 ${TILE[tone]}`;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, type: "spring", stiffness: 260, damping: 24 }} whileHover={href ? { y: -4 } : undefined}>
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </motion.div>
  );
}

/* ───────── table on desktop, stacked cards on mobile ───────── */
export type Col<T> = { key: string; label: string; cell: (r: T) => ReactNode; className?: string; hideMobile?: boolean };
export function DataTable<T>({ rows, cols, rowKey, href, empty, caption }: { rows: T[]; cols: Col<T>[]; rowKey: (r: T) => string; href?: (r: T) => string; empty?: ReactNode; caption: string }) {
  if (!rows.length) return <div className="rounded-card border-[1.5px] border-dashed border-line p-8 text-center text-muted">{empty ?? "Nothing matches these filters."}</div>;
  const [first, ...rest] = cols;
  return (
    <>
      <div className="wob relative hidden md:block">
        <Glass most={32} />
        <div className="overflow-x-auto rounded-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr>
                {cols.map((c) => (
                  <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-3 ${c.className ?? ""}`}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={rowKey(r)} className="transition-colors hover:bg-app/60">
                  {cols.map((c, i) => (
                    <td key={c.key} className={`px-4 py-3 align-middle ${c.className ?? ""}`}>
                      {i === 0 && href ? (
                        <Link href={href(r)} className="font-bold underline-offset-2 hover:underline">
                          {c.cell(r)}
                        </Link>
                      ) : (
                        c.cell(r)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ul className="space-y-2.5 md:hidden" aria-label={caption}>
        {rows.map((r) => (
          <li key={rowKey(r)} className="wob relative rounded-[24px] p-4">
            <Glass most={24} />
            {href ? (
              <Link href={href(r)} className="block font-bold">
                {first.cell(r)}
              </Link>
            ) : (
              <div className="font-bold">{first.cell(r)}</div>
            )}
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              {rest
                .filter((c) => !c.hideMobile)
                .map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-xs text-muted">{c.label}</dt>
                    <dd className="min-w-0 break-words font-semibold">{c.cell(r)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ───────── small helpers ───────── */
export function StatusChip<S extends string>({ s, map }: { s: S; map: Record<S, readonly [ChipTone, string]> }) {
  const [tone, label] = map[s];
  return <Chip tone={tone}>{label}</Chip>;
}
export const ago = (hours: number) => (hours < 1 ? "just now" : hours < 24 ? `${Math.round(hours)}h ago` : `${Math.round(hours / 24)}d ago`);
export function useAgo() {
  const now = useNow(30_000);
  return (e: LiveEntry) => (e.at ? (now ? ago((now - e.at) / 3_600_000) : "") : ago(e.minsAgo / 60));
}
export function csv(name: string, head: string[], rows: (string | number)[][]) {
  const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  download(name, [head.map(q).join(","), ...rows.map((r) => r.map(q).join(","))].join("\n"), "text/csv");
}
export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">{children}</div>;
}
