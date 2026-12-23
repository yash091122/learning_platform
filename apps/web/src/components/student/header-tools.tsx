"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { courses } from "@/lib/data";
import { assignments, notifications, recordings, tests, type Notice } from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { AwardIcon, BellIcon, BookIcon, CalendarIcon, ChecklistIcon, FileIcon, SearchIcon, VideoIcon } from "../icons";
import { Dialog } from "../kit";
import { SearchBox } from "./kit";

/* Read state is shared by the bell panel and the notifications page */
export function useNotifications() {
  const [readIds, setReadIds] = useStored<string[]>("notif-read", notifications.filter((n) => n.read).map((n) => n.id));
  const list = notifications.map((n) => ({ ...n, read: readIds.includes(n.id) }));
  return {
    list,
    unread: list.filter((n) => !n.read).length,
    markRead: (id: string) => setReadIds((r) => (r.includes(id) ? r : [...r, id])),
    markAll: () => setReadIds(notifications.map((n) => n.id)),
  };
}

export const NOTICE_ICON = { classes: CalendarIcon, payments: FileIcon, grades: AwardIcon, announcements: BellIcon } as const;
export const NOTICE_TONE = { classes: "bg-violet-soft text-violet-deep", payments: "bg-mint/40 text-ink", grades: "bg-butter/60 text-ink", announcements: "bg-brand-soft text-brand-deep" } as const;

export function NoticeRow({ n, onOpen, compact }: { n: Notice; onOpen: () => void; compact?: boolean }) {
  const Icon = NOTICE_ICON[n.kind];
  return (
    <Link
      href={n.href}
      onClick={onOpen}
      className={`group relative flex items-start gap-3 rounded-[20px] p-3 transition-colors hover:bg-white ${n.read ? "" : "bg-white/70"}`}
    >
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${NOTICE_TONE[n.kind]}`}>
        <Icon width={18} height={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={`text-sm ${n.read ? "font-semibold" : "font-extrabold"}`}>{n.title}</span>
          <span className="shrink-0 text-[11px] text-muted">{n.ago}</span>
        </span>
        <span className={`block text-sm text-muted ${compact ? "truncate" : ""}`}>{n.body}</span>
      </span>
      {!n.read && <span className="absolute right-3 top-9 h-2 w-2 rounded-full bg-live" aria-label="Unread" />}
    </Link>
  );
}

export function NotificationBell() {
  const { list, unread, markRead, markAll } = useNotifications();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <motion.button
        data-g="bell"
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.9 }}
        className="group relative grid h-12 w-12 shrink-0 place-items-center rounded-full border-[1.5px] border-line bg-white/70 shadow-soft backdrop-blur sm:h-14 sm:w-14"
      >
        <motion.span whileHover={{ rotate: [0, -18, 14, -8, 4, 0] }} transition={{ duration: 0.6 }}>
          <BellIcon />
        </motion.span>
        {unread > 0 && (
          <span className="absolute right-0 top-0 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-live text-[10px] font-extrabold text-white">
            <motion.span className="absolute inset-0 rounded-full bg-live" animate={{ scale: [1, 1.8], opacity: [0.5, 0] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }} />
            <span className="relative">{unread}</span>
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            style={{ originX: 1, originY: 0 }}
            className="fixed inset-x-3 top-24 z-50 rounded-[28px] border-[1.5px] border-white bg-app/95 p-3 shadow-lift backdrop-blur-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-16 sm:w-[380px]"
            role="dialog"
            aria-label="Notifications"
          >
            <div className="flex items-center justify-between px-2 pb-2 pt-1">
              <p className="font-extrabold">
                Notifications {unread > 0 && <span className="ml-1 rounded-pill bg-live px-2 py-0.5 text-[11px] text-white">{unread} new</span>}
              </p>
              <button onClick={markAll} disabled={!unread} className="min-h-11 rounded-pill px-3 text-sm font-bold text-brand-deep hover:bg-brand-soft disabled:opacity-40">
                Mark all as read
              </button>
            </div>
            <ul className="max-h-[50dvh] space-y-1 overflow-y-auto">
              {list.slice(0, 5).map((n) => (
                <li key={n.id}>
                  <NoticeRow n={n} compact onOpen={() => (markRead(n.id), setOpen(false))} />
                </li>
              ))}
            </ul>
            <Link href="/dashboard/notifications" onClick={() => setOpen(false)} className="mt-2 flex min-h-11 items-center justify-center rounded-pill bg-ink text-sm font-bold text-white">
              See all notifications
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────── search across my courses, recordings, assignments and tests ───────── */
export function AppSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const hit = (t: string) => t.toLowerCase().includes(s);
    return [
      ...courses.filter((c) => hit(c.title)).map((c) => ({ href: `/dashboard/courses/${c.id}`, label: c.title, kind: "Course", Icon: BookIcon })),
      ...recordings.filter((r) => hit(r.title)).map((r) => ({ href: `/dashboard/recordings/${r.id}`, label: r.title, kind: "Recording", Icon: VideoIcon })),
      ...assignments.filter((a) => hit(a.title)).map((a) => ({ href: `/dashboard/assignments/${a.id}`, label: a.title, kind: "Assignment", Icon: FileIcon })),
      ...tests.filter((t) => hit(t.title)).map((t) => ({ href: `/dashboard/tests/${t.id}`, label: t.title, kind: "Test", Icon: ChecklistIcon })),
    ].slice(0, 8);
  }, [q]);

  return (
    <>
      <motion.button
        aria-label="Search"
        onClick={() => setOpen(true)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.9 }}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-[1.5px] border-line bg-white/70 shadow-soft backdrop-blur sm:h-14 sm:w-14"
      >
        <SearchIcon />
      </motion.button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Search">
        <SearchBox value={q} onChange={setQ} placeholder="Courses, recordings, tests…" label="Search my learning" />
        <ul className="mt-4 min-h-24 space-y-1">
          <AnimatePresence initial={false}>
            {results.map((r) => (
              <motion.li key={r.href} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Link href={r.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-2xl px-3 py-2 hover:bg-white">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
                    <r.Icon width={17} height={17} />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{r.label}</span>
                  <span className="text-xs text-muted">{r.kind}</span>
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
          {q.trim().length >= 2 && !results.length && <li className="px-3 py-6 text-center text-sm text-muted">Nothing matches “{q}”. Try a topic like “trees”.</li>}
          {q.trim().length < 2 && <li className="px-3 py-6 text-center text-sm text-muted">Type at least 2 letters.</li>}
        </ul>
      </Dialog>
    </>
  );
}
