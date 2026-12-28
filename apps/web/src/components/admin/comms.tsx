"use client";

/* AD-15 Content (CMS), AD-16 Broadcasts, AD-18 Support tickets */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { AnimatePresence, motion, Reorder } from "motion/react";
import { Fragment, useRef, useState, type ReactNode } from "react";
import {
  AUDIENCES,
  audienceSize,
  broadcasts as broadcastSeed,
  cmsSeed,
  getUser,
  REPLY_TEMPLATES,
  team,
  tickets as ticketSeed,
  WA_TEMPLATES,
  type Broadcast,
  type Channel,
  type CmsBlock,
  type Priority,
  type Ticket,
} from "@/lib/admin";
import { BRAND } from "@/lib/site";
import { useNow, useStored } from "@/lib/use-now";
import { BellIcon, ChatIcon, DotsIcon, EyeIcon, MailIcon, WhatsAppIcon } from "../icons";
import { Button, Checkbox, Dialog, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { Chip, PageHead, Panel, PillTabs } from "../student/kit";
import { Avatar, Segmented, Toggle } from "../ui";
import { ago, Confirm, Guard, StatusChip, useAudit, usePatches, useStaff } from "./kit";
import { Glass } from "../glass";

/* ═════════ tiny markdown: **bold**, *italic*, ## heading, - list, [text](https://…). Rendered as React, never as HTML. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith("**")) out.push(<b key={m.index}>{t.slice(2, -2)}</b>);
    else if (t.startsWith("*")) out.push(<i key={m.index}>{t.slice(1, -1)}</i>);
    else {
      const [, label, href] = t.match(/\[([^\]]+)\]\(([^)]+)\)/)!;
      out.push(
        <a key={m.index} href={href} target="_blank" rel="noreferrer" className="font-bold text-brand-deep underline">
          {label}
        </a>,
      );
    }
    last = m.index! + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
export function Markdown({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => l.startsWith("- ")))
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.slice(2))}</li>
              ))}
            </ul>
          );
        return (
          <Fragment key={i}>
            {lines.map((l, j) =>
              l.startsWith("## ") ? (
                <h3 key={j} className="text-xl font-extrabold">
                  {inline(l.slice(3))}
                </h3>
              ) : (
                <p key={j}>{inline(l)}</p>
              ),
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

/* ═════════ AD-15 Content ═════════ */
type Version = { at: number; who: string; body: string };
type Cms = { draft: Record<string, string>; live: Record<string, string>; on: Record<string, boolean>; history: Record<string, Version[]> };
const GROUPS: [CmsBlock["kind"][], string][] = [
  [["bar", "banner"], "Banners"],
  [["sections", "faq", "testimonial"], "Home page"],
  [["page"], "Pages"],
];

const TOOLS = [
  ["B", "Bold"],
  ["I", "Italic"],
  ["H", "Heading"],
  ["•", "List item"],
  ["🔗", "Link"],
] as const;

export function AdminContent() {
  const toast = useToast();
  const { log } = useAudit();
  const staff = useStaff();
  const now = useNow(30_000);
  const [cms, setCms, ready] = useStored<Cms>("admin-cms", { draft: {}, live: {}, on: {}, history: {} });
  const [sel, setSel] = useState(cmsSeed[0].id);
  const [view, setView] = useState<"Edit" | "Preview">("Edit");
  const [hist, setHist] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const block = cmsSeed.find((b) => b.id === sel)!;
  const live = cms.live[sel] ?? block.body;
  const body = cms.draft[sel] ?? live;
  const on = cms.on[sel] ?? block.on;
  const dirty = body !== live;
  const versions = cms.history[sel] ?? [];
  const setBody = (v: string) => setCms((c) => ({ ...c, draft: { ...c.draft, [sel]: v } }));

  const wrap = (before: string, after = before, placeholder = "text") => {
    const el = ta.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: z } = el;
    const picked = body.slice(a, z) || placeholder;
    setBody(body.slice(0, a) + before + picked + after + body.slice(z));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + before.length, a + before.length + picked.length);
    });
  };
  const linePrefix = (p: string) => {
    const el = ta.current;
    if (!el) return;
    const start = body.lastIndexOf("\n", el.selectionStart - 1) + 1;
    setBody(body.slice(0, start) + p + body.slice(start));
    requestAnimationFrame(() => el.focus());
  };
  const format = (name: (typeof TOOLS)[number][1]) => {
    if (name === "Bold") wrap("**");
    else if (name === "Italic") wrap("*");
    else if (name === "Heading") linePrefix("## ");
    else if (name === "List item") linePrefix("- ");
    else wrap("[", "](https://)", "link text");
  };
  const publish = () => {
    setCms((c) => ({
      ...c,
      live: { ...c.live, [sel]: body },
      draft: Object.fromEntries(Object.entries(c.draft).filter(([k]) => k !== sel)),
      history: { ...c.history, [sel]: [{ at: Date.now(), who: staff.name, body: live }, ...(c.history[sel] ?? [])].slice(0, 10) },
    }));
    log({ action: "Published content", target: block.label, before: `${live.length} characters`, after: `${body.length} characters` });
    toast({ tone: "success", text: `${block.label} is live` });
  };

  return (
    <Guard perm="content">
      <PageHead title="Content" note="Banners, home page and site pages" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Content blocks" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:block lg:space-y-4 lg:overflow-visible lg:px-0">
          {GROUPS.map(([kinds, label]) => (
            <div key={label} className="contents lg:block">
              <p className="hidden px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted lg:block">{label}</p>
              {cmsSeed
                .filter((b) => kinds.includes(b.kind))
                .map((b) => (
                  <button key={b.id} onClick={() => (setSel(b.id), setView("Edit"))} aria-current={sel === b.id} className={`relative flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-pill px-4 text-sm font-semibold lg:w-full ${sel === b.id ? "text-white" : "bg-white/70 hover:bg-white lg:bg-transparent"}`}>
                    {sel === b.id && <motion.span layoutId="cms-sel" className="absolute inset-0 rounded-pill bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                    <span className="relative">{b.label}</span>
                    {cms.draft[b.id] !== undefined && cms.draft[b.id] !== (cms.live[b.id] ?? b.body) && <span className="relative h-2 w-2 rounded-full bg-brand" aria-label="unpublished changes" />}
                  </button>
                ))}
            </div>
          ))}
        </nav>

        <Panel className="min-w-0" aria-label={block.label}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold">{block.label}</h2>
              <p className="text-xs text-muted">{dirty ? "Unpublished changes" : versions[0] && now ? `Published ${ago((now - versions[0].at) / 3_600_000)} by ${versions[0].who}` : "Live"}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">Shown</span>
              <Toggle
                on={on}
                label={`Show ${block.label}`}
                onChange={() => {
                  setCms((c) => ({ ...c, on: { ...c.on, [sel]: !on } }));
                  log({ action: on ? "Hid content" : "Showed content", target: block.label });
                }}
              />
            </div>
          </div>
          {!ready ? (
            <div className="skeleton mt-4 h-64 rounded-2xl" />
          ) : block.kind === "sections" ? (
            <SectionsEditor value={body} onChange={setBody} />
          ) : (
            <>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Segmented label="Editor mode" options={["Edit", "Preview"] as const} value={view} onChange={setView} />
                {view === "Edit" && (
                  <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
                    {TOOLS.map(([l, name]) => (
                      <button key={name} onClick={() => format(name)} aria-label={name} title={name} className={`grid h-11 w-11 place-items-center rounded-xl bg-white text-sm hover:bg-app ${l === "B" ? "font-extrabold" : l === "I" ? "italic" : "font-bold"}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {view === "Edit" ? (
                <label className="mt-3 block">
                  <span className="sr-only">{block.label} text</span>
                  <textarea ref={ta} value={body} onChange={(e) => setBody(e.target.value)} rows={block.kind === "bar" ? 3 : 12} className="w-full rounded-2xl border-[1.5px] border-line bg-white p-4 font-mono text-sm outline-none focus:border-brand" />
                </label>
              ) : (
                <div className="mt-3 rounded-2xl border-[1.5px] border-dashed border-line bg-white p-5">
                  {block.kind === "bar" ? (
                    <div className="rounded-pill bg-ink px-4 py-2 text-center text-sm font-semibold text-white">{inline(body)}</div>
                  ) : block.kind === "banner" ? (
                    <div className="rounded-card bg-brand p-6">
                      <Markdown text={body} />
                    </div>
                  ) : (
                    <Markdown text={body} />
                  )}
                </div>
              )}
              <p className="mt-2 text-xs text-muted">**bold** · *italic* · ## heading · - list · [text](https://link)</p>
            </>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button disabled={!dirty} onClick={publish}>
              Publish
            </Button>
            <Button variant="ghost" disabled={!dirty} onClick={() => setCms((c) => ({ ...c, draft: Object.fromEntries(Object.entries(c.draft).filter(([k]) => k !== sel)) }))}>
              Discard changes
            </Button>
            <Button variant="ghost" onClick={() => setHist(true)}>
              Version history ({versions.length})
            </Button>
          </div>
        </Panel>
      </div>

      <Dialog open={hist} onClose={() => setHist(false)} title={`${block.label}: earlier versions`} wide>
        {versions.length ? (
          <ul className="max-h-[60vh] space-y-3 overflow-y-auto">
            {versions.map((v, i) => (
              <li key={v.at + i} className="rounded-2xl bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold">
                    Replaced {now ? ago((now - v.at) / 3_600_000) : ""} by {v.who}
                  </p>
                  <Button variant="ghost" className="!min-h-11 !px-4 text-sm" onClick={() => (setBody(v.body), setHist(false), setView("Preview"), toast({ tone: "success", text: "Restored as a draft. Publish to make it live." }))}>
                    Restore
                  </Button>
                </div>
                <pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap rounded-xl bg-app p-3 text-xs">{v.body}</pre>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No earlier versions yet. Each publish keeps the one it replaced.</p>
        )}
      </Dialog>
    </Guard>
  );
}

/* Home sections: drag to reorder, switch off to hide. Hidden lines are stored with a leading "~". */
function SectionsEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const items = value.split("\n").filter(Boolean);
  return (
    <Reorder.Group axis="y" values={items} onReorder={(v) => onChange(v.join("\n"))} className="mt-4 space-y-2">
      {items.map((it, i) => {
        const hidden = it.startsWith("~");
        const name = it.replace(/^~/, "");
        return (
          <Reorder.Item key={name} value={it} className="flex cursor-grab items-center gap-3 rounded-2xl bg-white p-3 active:cursor-grabbing">
            <DotsIcon width={18} height={18} className="rotate-90 text-muted" aria-hidden />
            <span className={`flex-1 font-semibold ${hidden ? "text-muted line-through" : ""}`}>{name}</span>
            <span className="flex">
              <button onClick={() => i > 0 && onChange([...items.slice(0, i - 1), it, items[i - 1], ...items.slice(i + 1)].join("\n"))} disabled={i === 0} aria-label={`Move ${name} up`} className="grid h-11 w-9 place-items-center rounded-lg text-muted hover:bg-app disabled:opacity-30">
                ↑
              </button>
              <button onClick={() => i < items.length - 1 && onChange([...items.slice(0, i), items[i + 1], it, ...items.slice(i + 2)].join("\n"))} disabled={i === items.length - 1} aria-label={`Move ${name} down`} className="grid h-11 w-9 place-items-center rounded-lg text-muted hover:bg-app disabled:opacity-30">
                ↓
              </button>
            </span>
            <Toggle on={!hidden} label={`Show ${name}`} onChange={() => onChange(items.map((x) => (x === it ? (hidden ? name : `~${name}`) : x)).join("\n"))} />
          </Reorder.Item>
        );
      })}
    </Reorder.Group>
  );
}

/* ═════════ AD-16 Broadcasts ═════════ */
type Sent = Broadcast & { sentAt?: number; scheduledFor?: string };
const CH_ICON: Record<Channel, typeof MailIcon> = { Email: MailIcon, WhatsApp: WhatsAppIcon, "In-app": BellIcon };

export function AdminBroadcasts() {
  const toast = useToast();
  const { log } = useAudit();
  const staff = useStaff();
  const now = useNow(1000);
  const { list, add } = usePatches<Sent>("admin-broadcasts", broadcastSeed);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [channels, setChannels] = useState<Channel[]>(["Email", "In-app"]);
  const [template, setTemplate] = useState(WA_TEMPLATES[3]);
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [when, setWhen] = useState<"Send now" | "Schedule">("Send now");
  const [at, setAt] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const size = audienceSize(audience);

  const check = () => {
    const e: Record<string, string> = {};
    if (title.trim().length < 4) e.title = "Add a subject (4 characters or more)";
    if (body.trim().length < 10) e.body = "Write the message (10 characters or more)";
    if (!channels.length) e.channels = "Pick at least one channel";
    if (when === "Schedule" && !at) e.at = "Pick when to send";
    setErr(e);
    return !Object.keys(e).length;
  };
  const send = () => {
    const b: Sent = { id: `bc${now}`, title: title.trim(), channels, audience, daysAgo: 0, status: when === "Schedule" ? "scheduled" : "sent", sent: size, delivered: 0, opened: 0, clicked: 0, sentAt: now, scheduledFor: when === "Schedule" ? at : undefined };
    add(b);
    log({ action: when === "Schedule" ? "Scheduled broadcast" : "Sent broadcast", target: b.title, after: `${audience} · ${size} people · ${channels.join(", ")}` });
    toast({ tone: "success", text: when === "Schedule" ? "Scheduled" : `Sending to ${size.toLocaleString("en-IN")} people` });
    setTitle("");
    setBody("");
  };
  /* delivery stats grow for a few seconds after a send in the demo */
  const stats = (b: Sent) => {
    if (!b.sentAt || b.status === "scheduled") return b;
    const k = Math.min(1, now ? (now - b.sentAt) / 12_000 : 0);
    return { ...b, delivered: Math.round(b.sent * 0.97 * k), opened: Math.round(b.sent * 0.48 * k * k), clicked: Math.round(b.sent * 0.12 * k * k) };
  };

  return (
    <Guard perm="broadcasts">
      <PageHead title="Broadcasts" note="Email, WhatsApp and in-app messages" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-start">
        <Panel className="space-y-4" aria-label="Compose">
          <h2 className="text-lg font-extrabold">Compose</h2>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Channels</legend>
            <div className="flex flex-wrap gap-2">
              {(["Email", "WhatsApp", "In-app"] as Channel[]).map((c) => {
                const Icon = CH_ICON[c];
                const onC = channels.includes(c);
                return (
                  <motion.button key={c} whileTap={{ scale: 0.94 }} aria-pressed={onC} onClick={() => (setChannels(onC ? channels.filter((x) => x !== c) : [...channels, c]), setErr((x) => ({ ...x, channels: "" })))} className={`inline-flex min-h-12 items-center gap-2 rounded-pill border-[1.5px] px-4 text-sm font-bold ${onC ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
                    <Icon width={16} height={16} /> {c}
                  </motion.button>
                );
              })}
            </div>
            {err.channels && <p className="mt-1 text-sm font-semibold text-danger">{err.channels}</p>}
          </fieldset>
          <SelectField label="Audience" options={AUDIENCES} value={audience} onChange={(e) => setAudience(e.target.value)} hint={`About ${size.toLocaleString("en-IN")} people. Those who opted out of a channel are skipped.`} />
          <Field label="Subject" value={title} onChange={(e) => (setTitle(e.target.value), setErr((x) => ({ ...x, title: "" })))} error={err.title} />
          <TextArea label="Message" rows={5} value={body} onChange={(e) => (setBody(e.target.value), setErr((x) => ({ ...x, body: "" })))} error={err.body} hint="Email and in-app. Use {first_name} to personalise." />
          {channels.includes("WhatsApp") && <SelectField label="WhatsApp template (approved)" options={WA_TEMPLATES} value={template} onChange={(e) => setTemplate(e.target.value)} hint="WhatsApp only allows pre-approved templates. Your subject fills {{1}}." />}
          <div>
            <p className="mb-1.5 text-sm font-semibold">When</p>
            <Segmented label="When to send" options={["Send now", "Schedule"] as const} value={when} onChange={setWhen} />
            {when === "Schedule" && <Field label="Send at (IST)" type="datetime-local" className="mt-3" value={at} onChange={(e) => (setAt(e.target.value), setErr((x) => ({ ...x, at: "" })))} error={err.at} />}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="ghost" onClick={() => check() && toast({ tone: "success", text: `Test sent to ${staff.email}` })}>
              Send test to me
            </Button>
            <Button className="flex-1" onClick={() => check() && setConfirm(true)}>
              {when === "Schedule" ? "Schedule" : "Send"} to {size.toLocaleString("en-IN")}
            </Button>
          </div>
        </Panel>

        <aside className="space-y-3 lg:sticky lg:top-6" aria-label="Preview">
          <p className="flex items-center gap-2 text-sm font-bold text-muted">
            <EyeIcon width={15} height={15} /> Preview
          </p>
          <AnimatePresence initial={false}>
            {channels.includes("Email") && (
              <motion.div key="e" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="wob relative rounded-card p-5">
                <Glass most={32} />
                <p className="text-xs text-muted">Email · from {BRAND}</p>
                <p className="mt-1 font-extrabold">{title || "Subject"}</p>
                <p className="mt-2 whitespace-pre-line text-sm">{(body || "Your message").replaceAll("{first_name}", "Aarav")}</p>
              </motion.div>
            )}
            {channels.includes("WhatsApp") && (
              <motion.div key="w" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="rounded-card bg-mint/30 p-5">
                <p className="text-xs text-muted">WhatsApp · {template}</p>
                <p className="mt-2 max-w-[85%] rounded-2xl rounded-tl-md bg-white p-3 text-sm shadow-soft">Hi Aarav, {title || "{{1}}"}. Open the app for details.</p>
              </motion.div>
            )}
            {channels.includes("In-app") && (
              <motion.div key="i" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="flex gap-3 rounded-card bg-ink p-4 text-white">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-ink">
                  <BellIcon width={18} height={18} />
                </span>
                <span className="min-w-0">
                  <b className="block truncate">{title || "Subject"}</b>
                  <span className="line-clamp-2 text-sm text-white/70">{(body || "Your message").replaceAll("{first_name}", "Aarav")}</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-extrabold">Sent and scheduled</h2>
      <ul className="space-y-3">
        {list.map((raw) => {
          const b = stats(raw);
          return (
            <li key={b.id} className="wob relative rounded-card p-5">
              <Glass most={32} />
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold">{b.title}</p>
                  <p className="text-sm text-muted">
                    {b.audience} · {b.channels.join(", ")} · {b.status === "scheduled" ? `for ${b.scheduledFor?.replace("T", " ")}` : b.sentAt ? "just now" : ago(b.daysAgo * 24)}
                  </p>
                </div>
                <Chip tone={b.status === "scheduled" ? "violet" : "mint"}>{b.status === "scheduled" ? "Scheduled" : "Sent"}</Chip>
              </div>
              {b.status === "sent" && (
                <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["Sent", b.sent],
                    ["Delivered", b.delivered],
                    ["Opened", b.opened],
                    ["Clicked", b.clicked],
                  ].map(([l, v], i) => (
                    <div key={l as string} className="rounded-2xl bg-white p-3">
                      <dt className="text-xs text-muted">{l}</dt>
                      <dd className="text-lg font-extrabold tabular-nums">
                        {(v as number).toLocaleString("en-IN")}
                        {i > 0 && <span className="ml-1 text-xs font-semibold text-muted">{Math.round(((v as number) / b.sent) * 100)}%</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          );
        })}
      </ul>

      <Confirm
        open={confirm}
        onClose={() => setConfirm(false)}
        title={when === "Schedule" ? "Schedule this broadcast?" : `Send to ${size.toLocaleString("en-IN")} people now?`}
        body={`${audience} · ${channels.join(", ")}. This cannot be recalled once sent.`}
        confirmLabel={when === "Schedule" ? "Schedule" : "Send now"}
        onConfirm={send}
      />
    </Guard>
  );
}

/* ═════════ AD-18 Support ═════════ */
type T = Ticket & { assignee?: string };
const PRI: Record<Priority, ["muted" | "violet" | "brand" | "danger", string]> = { low: ["muted", "Low"], normal: ["violet", "Normal"], high: ["brand", "High"], urgent: ["danger", "Urgent"] };
const TK_TABS = ["Open", "Pending", "Closed", "All"] as const;
const PRI_ORDER: Priority[] = ["urgent", "high", "normal", "low"];

export function AdminSupport() {
  const { list, patch } = usePatches<T>("admin-tickets", ticketSeed);
  const [tab, setTab] = useState<(typeof TK_TABS)[number]>("Open");
  const [pri, setPri] = useState("Any priority");
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = list
    .filter((t) => tab === "All" || t.status === tab.toLowerCase())
    .filter((t) => pri === "Any priority" || t.priority === pri.toLowerCase())
    .sort((a, b) => PRI_ORDER.indexOf(a.priority) - PRI_ORDER.indexOf(b.priority) || b.hoursAgo - a.hoursAgo);
  const counts = Object.fromEntries(TK_TABS.map((t) => [t, list.filter((x) => t === "All" || x.status === t.toLowerCase()).length])) as Record<(typeof TK_TABS)[number], number>;
  const open = list.find((t) => t.id === openId);

  return (
    <Guard perm="support">
      <PageHead title="Support" note={`${counts.Open} open · urgent first`} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <PillTabs tabs={TK_TABS} value={tab} onChange={setTab} counts={counts} label="Ticket status" />
        <SelectField label="Priority" className="sm:w-48" options={["Any priority", "Urgent", "High", "Normal", "Low"]} value={pri} onChange={(e) => setPri(e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start">
        <div className={open ? "hidden lg:block" : ""}>
          {shown.length ? (
            <ul className="space-y-2.5">
              {shown.map((t) => {
                const u = getUser(t.userId);
                const overdue = (t.priority === "urgent" && t.hoursAgo > 1) || (t.priority === "high" && t.hoursAgo > 4);
                return (
                  <li key={t.id}>
                    <button onClick={() => setOpenId(t.id)} aria-current={t.id === openId} className={`wob relative w-full rounded-[24px] p-4 text-left ${t.id === openId ? "[--rim:var(--color-ink)]" : ""}`}>
                      <Glass most={24} />
                      <span className="flex items-center justify-between gap-2 text-xs text-muted">
                        <span className="font-mono">{t.id}</span>
                        <span className={overdue && t.status !== "closed" ? "font-bold text-danger" : ""}>{ago(t.hoursAgo)}</span>
                      </span>
                      <b className="mt-1 block truncate">{t.subject}</b>
                      <span className="block truncate text-sm text-muted">{u?.name}</span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        <StatusChip s={t.priority} map={PRI} />
                        <Chip>{t.category}</Chip>
                        {t.source === "contact form" && <Chip tone="butter">Contact form</Chip>}
                        {t.assignee && <Chip tone="ink">{t.assignee.split(" ")[0]}</Chip>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="Inbox zero" body="No tickets here." />
          )}
        </div>
        {open ? <TicketThread key={open.id} t={open} onBack={() => setOpenId(null)} onPatch={(p) => patch(open.id, p)} /> : <div className="hidden min-h-80 place-items-center rounded-card border-[1.5px] border-dashed border-line text-sm text-muted lg:grid">Pick a ticket</div>}
      </div>
    </Guard>
  );
}

function TicketThread({ t, onBack, onPatch }: { t: T; onBack: () => void; onPatch: (p: Partial<T>) => void }) {
  const toast = useToast();
  const { log } = useAudit();
  const staff = useStaff();
  const u = getUser(t.userId);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [closeAfter, setCloseAfter] = useState(false);
  const [closing, setClosing] = useState(false);
  const reply = () => {
    if (text.trim().length < 5) return setErr("Write a reply (5 characters or more)");
    onPatch({ thread: [...t.thread, { from: "agent", text: text.trim(), ago: "just now" }], status: closeAfter ? "closed" : "pending", assignee: t.assignee ?? staff.name });
    setText("");
    toast({ tone: "success", text: closeAfter ? "Replied and closed" : "Reply sent. Waiting on the user." });
  };
  return (
    <Panel className="min-w-0" aria-label={`Ticket ${t.id}`}>
      <button onClick={onBack} className="mb-2 min-h-11 text-sm font-bold text-muted lg:hidden">
        ← All tickets
      </button>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted">{t.id}</p>
          <h2 className="text-xl font-extrabold">{t.subject}</h2>
        </div>
        <StatusChip s={t.priority} map={PRI} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {u && (
          <Link href={`/admin/users/${u.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-white px-3 text-sm font-bold hover:bg-app"><Liquid clear />
            <Avatar seed={u.seed} size={26} ring={false} /> {u.name}
          </Link>
        )}
        {t.orderId && (
          <Link href={`/admin/payments?q=${t.orderId}`} className="inline-flex min-h-11 items-center rounded-pill bg-white px-3 font-mono text-xs font-bold hover:bg-app"><Liquid clear />
            {t.orderId}
          </Link>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <SelectField label="Assigned to" options={["Nobody", ...team.filter((m) => m.status === "active").map((m) => m.name)]} value={t.assignee ?? "Nobody"} onChange={(e) => (onPatch({ assignee: e.target.value === "Nobody" ? undefined : e.target.value }), log({ action: "Assigned ticket", target: t.id, before: t.assignee ?? "nobody", after: e.target.value }))} />
        <SelectField label="Priority" options={PRI_ORDER} value={t.priority} onChange={(e) => onPatch({ priority: e.target.value as Priority })} />
      </div>
      <ul className="mt-4 space-y-2.5">
        {t.thread.map((m, i) => (
          <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`max-w-[90%] rounded-[22px] p-3.5 text-sm ${m.from === "agent" ? "ml-auto rounded-tr-md bg-violet-soft" : "rounded-tl-md bg-app"}`}>
            <p>{m.text}</p>
            <p className="mt-1 text-xs text-muted">
              {m.from === "agent" ? "Team" : u?.name.split(" ")[0]} · {m.ago}
            </p>
          </motion.li>
        ))}
      </ul>
      {t.status === "closed" ? (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl bg-mint/30 p-3 text-sm font-semibold">
          Closed
          <Button variant="ghost" className="!min-h-11 !px-4 text-sm" onClick={() => onPatch({ status: "open" })}>
            Reopen
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <SelectField label="Template" options={["None", ...REPLY_TEMPLATES.map(([n]) => n)]} onChange={(e) => setText(REPLY_TEMPLATES.find(([n]) => n === e.target.value)?.[1] ?? text)} />
          <TextArea label="Reply" rows={4} value={text} onChange={(e) => (setText(e.target.value), setErr(""))} error={err} />
          <Checkbox label="Close the ticket after replying" checked={closeAfter} onChange={setCloseAfter} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={reply}>
              <ChatIcon width={15} height={15} /> Send reply
            </Button>
            <Button variant="ghost" onClick={() => setClosing(true)}>
              Close without reply
            </Button>
          </div>
        </div>
      )}
      <Confirm
        open={closing}
        onClose={() => setClosing(false)}
        title="Close this ticket?"
        body="The user can reopen it by replying to the email."
        confirmLabel="Close ticket"
        onConfirm={() => {
          onPatch({ status: "closed" });
          toast({ tone: "success", text: "Closed", action: { label: "Undo", run: () => onPatch({ status: t.status }) } });
        }}
      />
    </Panel>
  );
}
