"use client";

/* S-22 Settings: profile, notifications, security, privacy, language and time zone. */

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { download } from "@/lib/checkout";
import { student } from "@/lib/data";
import { DEMO } from "@/lib/mock-auth";
import { useNow, useStored } from "@/lib/use-now";
import { changePasswordSchema, fieldErrors, profileSchema } from "@/lib/validation";
import { CheckIcon, LockIcon, LogoutIcon } from "../icons";
import { Button, Dialog, Field, PasswordField, SelectField, useToast } from "../kit";
import { Avatar, Toggle } from "../ui";
import { Panel, PillTabs } from "./kit";

const TABS = ["Profile", "Notifications", "Security", "Privacy", "Language"] as const;
type Tab = (typeof TABS)[number];

export function Settings() {
  const [tab, setTab] = useState<Tab>("Profile");
  return (
    <>
      <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Settings sections" className="mb-5" />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className="max-w-3xl">
          {tab === "Profile" && <ProfileForm />}
          {tab === "Notifications" && <NotificationPrefs />}
          {tab === "Security" && <Security />}
          {tab === "Privacy" && <Privacy />}
          {tab === "Language" && <Language />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

/* ───────── profile ───────── */
type Profile = { name: string; email: string; phone: string; college: string };
function ProfileForm() {
  const toast = useToast();
  const [saved, setSaved] = useStored<Profile>("profile", { name: student.fullName, email: DEMO.email, phone: "9876543210", college: "" });
  const [draft, setDraft] = useState<Profile | null>(null);
  const v = draft ?? saved;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Profile) => (e: { target: { value: string } }) => {
    setDraft({ ...v, [k]: e.target.value });
    setErrors((x) => ({ ...x, [k]: "" }));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = profileSchema.safeParse(v);
    if (!r.success) return setErrors(fieldErrors(r.error));
    setBusy(true);
    setTimeout(() => {
      const emailChanged = r.data.email !== saved.email;
      setSaved(r.data);
      setDraft(null);
      setBusy(false);
      toast({ tone: "success", text: emailChanged ? "Saved. We sent a link to your new email to confirm it." : "Profile saved" });
    }, 700);
  };
  return (
    <Panel>
      <div className="mb-5 flex items-center gap-4">
        <Avatar seed={student.avatarSeed} size={72} label={`${student.name}'s avatar`} />
        <div>
          <p className="text-lg font-extrabold">{saved.name}</p>
          <p className="text-sm text-muted">Your name appears on certificates</p>
        </div>
      </div>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full name" autoComplete="name" value={v.name} onChange={set("name")} error={errors.name} />
        <Field label="Email" type="email" autoComplete="email" value={v.email} onChange={set("email")} error={errors.email} hint="A change needs confirming from the new inbox" />
        <Field label="Mobile" type="tel" inputMode="numeric" prefix="+91" autoComplete="tel-national" maxLength={10} value={v.phone} onChange={set("phone")} error={errors.phone} />
        <Field label="College" optional autoComplete="organization" value={v.college} onChange={set("college")} error={errors.college} />
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" loading={busy} disabled={!draft}>
            Save changes
          </Button>
          {draft && (
            <Button type="button" variant="ghost" onClick={() => (setDraft(null), setErrors({}))}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Panel>
  );
}

/* ───────── notifications ───────── */
const CHANNELS = ["Email", "WhatsApp", "Push"] as const;
const TYPES: NotifType[] = [
  { id: "classes", label: "Class reminders", hint: "24 hours and 10 minutes before" },
  { id: "grades", label: "Assignments and grades", hint: "Due dates and new marks" },
  { id: "payments", label: "Payments and receipts", hint: "Email receipts are always sent", lock: "Email" },
  { id: "announcements", label: "Announcements", hint: "From your tutors and us" },
  { id: "digest", label: "Weekly progress digest", hint: "Every Sunday morning" },
];
export type NotifType = { id: string; label: string; hint: string; lock?: (typeof CHANNELS)[number] };
const defaults = (types: NotifType[]) => Object.fromEntries(types.flatMap((t) => CHANNELS.map((c) => [`${t.id}:${c}`, t.id !== "digest" || c === "Email"])));

export function NotificationPrefs({ types = TYPES, store = "notif-prefs" }: { types?: NotifType[]; store?: string }) {
  const [prefs, setPrefs] = useStored<Record<string, boolean>>(store, defaults(types));
  const [quiet, setQuiet] = useStored(store === "notif-prefs" ? "quiet-hours" : `${store}-quiet`, true);
  return (
    <div className="space-y-4">
      <Panel aria-labelledby="np">
        <h2 id="np" className="text-lg font-extrabold">
          What reaches you, and where
        </h2>
        <p className="text-sm text-muted">Changes save on their own.</p>
        <div className="mt-4 hidden grid-cols-[1fr_repeat(3,72px)] items-center gap-y-1 text-center text-xs font-bold uppercase tracking-wider text-muted sm:grid">
          <span />
          {CHANNELS.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
        <ul className="divide-y divide-line">
          {types.map((t) => (
            <li key={t.id} className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-[1fr_repeat(3,72px)] sm:items-center sm:gap-0">
              <span>
                <span className="block font-bold">{t.label}</span>
                <span className="block text-sm text-muted">{t.hint}</span>
              </span>
              <span className="flex justify-between gap-2 sm:contents">
                {CHANNELS.map((c) => {
                  const key = `${t.id}:${c}`;
                  const locked = t.lock === c;
                  return (
                    <span key={c} className="flex flex-col items-center gap-1 sm:flex-row sm:justify-center">
                      <span className="text-xs font-semibold text-muted sm:hidden">{c}</span>
                      {locked ? (
                        <span className="grid h-8 w-14 place-items-center rounded-pill bg-ink/10 text-muted" title="Always on" aria-label={`${t.label} by ${c}: always on`}>
                          <LockIcon width={13} height={13} />
                        </span>
                      ) : (
                        <Toggle on={!!prefs[key]} label={`${t.label} by ${c}`} onChange={() => setPrefs({ ...prefs, [key]: !prefs[key] })} />
                      )}
                    </span>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className="flex items-center gap-4">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Quiet hours</span>
          <span className="block text-sm text-muted">No WhatsApp or push between 11 PM and 7 AM, except class starting soon</span>
        </span>
        <Toggle on={quiet} label="Quiet hours" onChange={() => setQuiet(!quiet)} />
      </Panel>
    </div>
  );
}

/* ───────── security ───────── */
const SESSIONS = [
  { id: "s1", device: "Chrome on Mac", where: "Pune · this device", current: true },
  { id: "s2", device: "App on Android phone", where: "Pune · 2 hours ago" },
  { id: "s3", device: "Safari on iPad", where: "Mumbai · 6 days ago" },
];
export function Security() {
  const toast = useToast();
  const router = useRouter();
  const [v, setV] = useState({ current: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useStored<string[]>("ended-sessions", []);
  const [confirm, setConfirm] = useState(false);
  const live = SESSIONS.filter((s) => !gone.includes(s.id));
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    setV({ ...v, [k]: e.target.value });
    setErrors((x) => ({ ...x, [k]: "" }));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = changePasswordSchema.safeParse(v);
    if (!r.success) return setErrors(fieldErrors(r.error));
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (v.current !== DEMO.password) return setErrors({ current: "That is not your current password" });
      setV({ current: "", password: "", confirm: "" });
      toast({ tone: "success", text: "Password changed. Other devices were logged out." });
      setGone(SESSIONS.filter((s) => !s.current).map((s) => s.id));
    }, 800);
  };
  const endSession = (id: string) => {
    setGone([...gone, id]);
    toast({ tone: "success", text: "Logged out of that device", action: { label: "Undo", run: () => setGone(gone) } });
  };

  return (
    <div className="space-y-4">
      <Panel aria-labelledby="pw">
        <h2 id="pw" className="text-lg font-extrabold">
          Change password
        </h2>
        <form onSubmit={submit} noValidate className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordField label="Current password" autoComplete="current-password" value={v.current} onChange={set("current")} error={errors.current} className="sm:col-span-2" />
          <PasswordField label="New password" meter autoComplete="new-password" value={v.password} onChange={set("password")} error={errors.password} />
          <PasswordField label="Repeat new password" autoComplete="new-password" value={v.confirm} onChange={set("confirm")} error={errors.confirm} />
          <div className="sm:col-span-2">
            <Button type="submit" loading={busy}>
              Update password
            </Button>
          </div>
        </form>
      </Panel>
      <Panel aria-labelledby="sess">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="sess" className="text-lg font-extrabold">
            Where you are logged in
          </h2>
          {live.length > 1 && (
            <button onClick={() => setConfirm(true)} className="min-h-11 rounded-pill px-4 text-sm font-bold text-danger hover:bg-danger/10">
              Log out of all other devices
            </button>
          )}
        </div>
        <ul className="mt-3 space-y-2">
          <AnimatePresence initial={false}>
            {live.map((s) => (
              <motion.li key={s.id} layout exit={{ opacity: 0, x: 40 }} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.current ? "bg-success" : "bg-ink/20"}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{s.device}</span>
                  <span className="block text-sm text-muted">{s.where}</span>
                </span>
                {s.current ? (
                  <span className="text-xs font-bold text-success">Active now</span>
                ) : (
                  <button onClick={() => endSession(s.id)} aria-label={`Log out of ${s.device}`} className="grid h-11 w-11 place-items-center rounded-full hover:bg-danger/10 hover:text-danger">
                    <LogoutIcon width={17} height={17} />
                  </button>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </Panel>
      <Panel className="flex flex-wrap items-center justify-between gap-3">
        <span>
          <span className="block font-bold">Log out on this device</span>
          <span className="block text-sm text-muted">You can log back in any time</span>
        </span>
        <Button variant="ghost" onClick={() => router.push("/login")}>
          <LogoutIcon width={16} height={16} /> Log out
        </Button>
      </Panel>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Log out everywhere else?">
        <p className="text-muted">Phones and other browsers will need to log in again. This device stays logged in.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="dark"
            onClick={() => {
              setGone(SESSIONS.filter((s) => !s.current).map((s) => s.id));
              setConfirm(false);
              toast({ tone: "success", text: "Logged out of all other devices" });
            }}
          >
            Log them out
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

/* ───────── privacy ───────── */
function Privacy() {
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const exportData = () => {
    setPreparing(true);
    setTimeout(() => {
      const data = Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]));
      download("my-data.json", JSON.stringify({ student: student.fullName, exportedAt: new Date().toISOString(), data }, null, 2), "application/json");
      setPreparing(false);
      toast({ tone: "success", text: "Your data file is downloaded" });
    }, 900);
  };
  const del = (e: FormEvent) => {
    e.preventDefault();
    if (!pw) return setErr("Enter your password to confirm");
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (pw !== DEMO.password) return setErr("That password is not right");
      setOpen(false);
      router.push("/?deleted=1");
    }, 800);
  };
  return (
    <div className="space-y-4">
      <Panel className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Download my data</span>
          <span className="block text-sm text-muted">Profile, progress, notes, submissions and payments, in one file</span>
        </span>
        <Button variant="dark" loading={preparing} onClick={exportData}>
          Download
        </Button>
      </Panel>
      <section className="rounded-card border-[1.5px] border-danger/40 bg-danger/5 p-5 sm:p-6">
        <h2 className="font-extrabold text-danger">Delete account</h2>
        <p className="mt-1 text-sm text-muted">This removes your profile, progress and certificates for good. Invoices are kept for 8 years, as the law asks. Active courses are not refunded.</p>
        <Button variant="ghost" className="mt-4 !border-danger/40 !text-danger" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </section>
      <Dialog open={open} onClose={() => (setOpen(false), setPw(""), setErr(""))} title="Delete your account?">
        <form onSubmit={del} noValidate>
          <p className="text-muted">This cannot be undone. Enter your password to confirm.</p>
          <PasswordField label="Password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => (setPw(e.target.value), setErr(""))} error={err} className="mt-4" />
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button type="submit" variant="dark" loading={busy} className="!bg-danger">
              Delete for good
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

/* ───────── language and time zone ───────── */
const ZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York"];
function Language() {
  const [lang, setLang] = useStored("lang", "English");
  const [zone, setZone] = useStored("tz", "Asia/Kolkata");
  const now = useNow(30_000);
  const toast = useToast();
  return (
    <Panel>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Language"
          options={["English", "Hinglish", "Hindi"]}
          value={lang}
          onChange={(e) => {
            setLang(e.target.value);
            toast({ tone: "success", text: `Language set to ${e.target.value}` });
          }}
        />
        <SelectField label="Time zone" options={ZONES} value={zone} onChange={(e) => setZone(e.target.value)} />
      </div>
      <motion.p key={zone} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex items-center gap-2 rounded-2xl bg-violet-soft p-4 text-sm">
        <CheckIcon width={16} height={16} />
        {now ? (
          <span>
            It is <b>{new Intl.DateTimeFormat("en-IN", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(now)}</b> in {zone.split("/")[1].replace("_", " ")}. Class times show in this zone.
          </span>
        ) : (
          <span>Class times show in this zone.</span>
        )}
      </motion.p>
    </Panel>
  );
}
