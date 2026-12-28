"use client";

/* T-15 Tutor settings: public profile, payout details, availability, notifications, security with 2FA. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Language } from "@/lib/catalog";
import { DEMO } from "@/lib/mock-auth";
import { ME } from "@/lib/tutor";
import { useStored } from "@/lib/use-now";
import {
  fieldErrors,
  payoutSchema,
  tutorProfileSchema,
} from "@/lib/validation";
import { CheckIcon, EyeIcon, ShieldIcon, StarIcon, UploadIcon } from "../icons";
import { Button, Checkbox, Dialog, Field, TextArea, useToast } from "../kit";
import { Avatar, Segmented, Toggle } from "../ui";
import { Chip, Panel, PillTabs } from "../student/kit";
import {
  NotificationPrefs,
  Security,
  type NotifType,
} from "../student/settings";
import { ListEditor } from "./course-editor";

const TABS = [
  "Profile",
  "Payouts",
  "Availability",
  "Notifications",
  "Security",
] as const;
type Tab = (typeof TABS)[number];

export function TutorSettings() {
  const [tab, setTab] = useState<Tab>("Profile");
  return (
    <>
      <PillTabs
        tabs={TABS}
        value={tab}
        onChange={setTab}
        label="Settings sections"
        className="mb-5"
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.22 }}
          className="max-w-3xl"
        >
          {tab === "Profile" && <ProfileForm />}
          {tab === "Payouts" && <Payouts />}
          {tab === "Availability" && <Availability />}
          {tab === "Notifications" && (
            <NotificationPrefs types={T_TYPES} store="tutor-notif-prefs" />
          )}
          {tab === "Security" && (
            <div className="space-y-4">
              <TwoFactor />
              <Security />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

/* ───────── profile ───────── */
type Profile = {
  photo: string;
  name: string;
  headline: string;
  bio: string;
  background: string[];
  skills: string[];
  languages: Language[];
  linkedin: string;
  website: string;
  intro: string;
};
const START: Profile = {
  photo: "",
  name: ME.name,
  headline: ME.headline,
  bio: ME.bio,
  background: ME.background,
  skills: ME.skills,
  languages: ME.languages,
  linkedin: "",
  website: "",
  intro: "",
};
const LANGS: Language[] = ["English", "Hinglish", "Hindi"];

/* Centre-crop to a 256px square so the stored photo stays small */
function squarePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      c.getContext("2d")!.drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        256,
        256,
      );
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function ProfileForm() {
  const toast = useToast();
  const [saved, setSaved] = useStored<Profile>("tutor-profile", START);
  const [v, setV] = useState<Profile | null>(null);
  const p = v ?? saved;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const set = <K extends keyof Profile>(k: K, val: Profile[K]) => {
    setV({ ...p, [k]: val });
    setErrors((x) => ({ ...x, [k]: "" }));
  };
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/"))
      return setErrors((x) => ({ ...x, photo: "Pick a JPG or PNG" }));
    if (f.size > 5 * 1024 * 1024)
      return setErrors((x) => ({ ...x, photo: "Keep the photo under 5 MB" }));
    set("photo", await squarePhoto(f));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = {
      ...p,
      background: p.background.filter((x) => x.trim()),
      skills: p.skills.filter((x) => x.trim()),
    };
    const r = tutorProfileSchema.safeParse(clean);
    if (!r.success) {
      setErrors(fieldErrors(r.error));
      return toast({ tone: "error", text: "A few fields need a look" });
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setSaved(clean);
      setV(null);
      toast({ tone: "success", text: "Profile saved" });
    }, 600);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Panel className="flex flex-wrap items-center gap-4" aria-label="Photo">
        <span className="relative">
          {p.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- local data URL
            <img
              src={p.photo}
              alt="Your photo"
              className="h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <Avatar seed={ME.avatarSeed} size={80} label="Your photo" />
          )}
        </span>
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-bold">Profile photo</p>
          <p className="text-sm text-muted">
            A clear face photo. Square crop, under 5 MB.
          </p>
          {errors.photo && (
            <p role="alert" className="mt-1 text-sm font-semibold text-danger">
              {errors.photo}
            </p>
          )}
        </div>
        <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-pill bg-white px-5 text-sm font-bold focus-within:ring-4 focus-within:ring-brand-soft"><Liquid clear />
          <UploadIcon width={16} height={16} /> Upload
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={pick}
          />
        </label>
      </Panel>

      <Panel
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        aria-label="About you"
      >
        <Field
          label="Full name"
          autoComplete="name"
          value={p.name}
          onChange={(e) => set("name", e.target.value)}
          error={errors.name}
        />
        <Field
          label="Headline"
          value={p.headline}
          onChange={(e) => set("headline", e.target.value)}
          error={errors.headline}
          hint={`${p.headline.length}/80`}
        />
        <TextArea
          label="Bio"
          rows={5}
          className="sm:col-span-2"
          value={p.bio}
          onChange={(e) => set("bio", e.target.value)}
          error={errors.bio}
          hint={`${p.bio.trim().length}/800 · at least 80`}
        />
      </Panel>

      <Panel
        className="grid grid-cols-1 gap-5 sm:grid-cols-2"
        aria-label="Experience"
      >
        <div>
          <ListEditor
            label="Where you have worked"
            items={p.background}
            onChange={(x) => set("background", x)}
            placeholder="e.g. SDE-2 at a payments startup"
          />
          {errors.background && (
            <p className="mt-1 text-sm font-semibold text-danger">
              {errors.background}
            </p>
          )}
          <p className="mt-1 text-xs text-muted">
            Describe the role. Name a company only if you have its permission.
          </p>
        </div>
        <div>
          <ListEditor
            label="Skills"
            items={p.skills}
            onChange={(x) => set("skills", x)}
            placeholder="e.g. Graphs"
          />
          {errors.skills && (
            <p className="mt-1 text-sm font-semibold text-danger">
              {errors.skills}
            </p>
          )}
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-sm font-semibold">
            Languages you teach in
          </legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {LANGS.map((l) => (
              <Checkbox
                key={l}
                label={l}
                checked={p.languages.includes(l)}
                onChange={(c) =>
                  set(
                    "languages",
                    c
                      ? [...p.languages, l]
                      : p.languages.filter((x) => x !== l),
                  )
                }
              />
            ))}
          </div>
          {errors.languages && (
            <p className="mt-1 text-sm font-semibold text-danger">
              {errors.languages}
            </p>
          )}
        </fieldset>
      </Panel>

      <Panel
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        aria-label="Links"
      >
        <Field
          label="LinkedIn"
          type="url"
          optional
          placeholder="https://linkedin.com/in/you"
          value={p.linkedin}
          onChange={(e) => set("linkedin", e.target.value)}
          error={errors.linkedin}
        />
        <Field
          label="Website or blog"
          type="url"
          optional
          placeholder="https://"
          value={p.website}
          onChange={(e) => set("website", e.target.value)}
          error={errors.website}
        />
        <Field
          label="Intro video link"
          type="url"
          optional
          className="sm:col-span-2"
          placeholder="A 1 to 2 minute hello, unlisted is fine"
          value={p.intro}
          onChange={(e) => set("intro", e.target.value)}
          error={errors.intro}
        />
      </Panel>

      <div className="sticky bottom-24 z-10 flex gap-2 rounded-pill bg-white/90 p-2 shadow-soft backdrop-blur lg:bottom-4">
        <Button type="button" variant="ghost" onClick={() => setPreview(true)}>
          <EyeIcon width={16} height={16} /> Preview
        </Button>
        <Button type="submit" loading={busy} disabled={!v} className="flex-1">
          {v ? "Save changes" : "Saved"}
        </Button>
      </div>

      <Dialog
        open={preview}
        onClose={() => setPreview(false)}
        title="Your public page"
        wide
      >
        <div className="rounded-card bg-gradient-to-b from-brand-soft to-app p-5 text-center">
          {p.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- local data URL
            <img
              src={p.photo}
              alt=""
              className="mx-auto h-24 w-24 rounded-full object-cover"
            />
          ) : (
            <span className="inline-block">
              <Avatar seed={ME.avatarSeed} size={96} />
            </span>
          )}
          <p className="mt-3 text-2xl font-extrabold">
            {p.name || "Your name"}
          </p>
          <p className="text-muted">{p.headline}</p>
          <p className="mt-2 inline-flex items-center gap-1 text-sm font-bold">
            <StarIcon width={14} height={14} className="text-butter" />{" "}
            {ME.rating} · {ME.students.toLocaleString("en-IN")} students
          </p>
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">
          {p.bio}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {[...p.background, ...p.skills].filter(Boolean).map((x) => (
            <Chip key={x}>{x}</Chip>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          Teaches in {p.languages.join(", ") || "—"}
        </p>
        <Link
          href={`/tutors/${ME.slug}`}
          target="_blank"
          className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-brand-deep underline underline-offset-2"
        >
          Open the live page
        </Link>
      </Dialog>
    </form>
  );
}

/* ───────── payouts ───────── */
type Payout = {
  method: "bank" | "upi";
  label: string;
  status: "verified" | "verifying";
};
const mask = (s: string) => `•••• ${s.slice(-4)}`;

function Payouts() {
  const toast = useToast();
  const [saved, setSaved] = useStored<Payout>("tutor-payout", {
    method: "bank",
    label: `Savings account ${mask("50100023914821")} · BANK0001234`,
    status: "verified",
  });
  const [editing, setEditing] = useState(false);
  const [method, setMethod] = useState<"Bank account" | "UPI">("Bank account");
  const [v, setV] = useState({
    holder: "",
    account: "",
    confirm: "",
    ifsc: "",
    upi: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof v) => (e: ChangeEvent<HTMLInputElement>) => (
    setV({ ...v, [k]: e.target.value }),
    setErrors((x) => ({ ...x, [k]: "" }))
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const m = method === "UPI" ? "upi" : "bank";
    const r = payoutSchema.safeParse({ method: m, ...v });
    if (!r.success) return setErrors(fieldErrors(r.error));
    if (m === "bank" && v.account !== v.confirm)
      return setErrors({ confirm: "Account numbers do not match" });
    const label =
      r.data.method === "upi"
        ? `UPI ${r.data.upi.replace(/^(.{2}).*(@.*)$/, "$1•••$2")}`
        : `Account ${mask(r.data.account)} · ${r.data.ifsc}`;
    setSaved({ method: m, label, status: "verifying" });
    setEditing(false);
    setV({ holder: "", account: "", confirm: "", ifsc: "", upi: "" });
    toast({ tone: "success", text: "Saved. We are verifying it now." });
    setTimeout(() => setSaved({ method: m, label, status: "verified" }), 4000);
  };

  return (
    <div className="space-y-4">
      <Panel aria-labelledby="po-h">
        <h2 id="po-h" className="text-lg font-extrabold">
          Where payouts go
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mint/40">
            <ShieldIcon width={18} height={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{saved.label}</span>
            <span className="block text-sm text-muted">
              {saved.method === "upi" ? "UPI" : "Bank transfer"} · 5th and 20th
              of each month
            </span>
          </span>
          {saved.status === "verified" ? (
            <Chip tone="mint">Verified</Chip>
          ) : (
            <motion.span
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ repeat: Infinity, duration: 1.4 }}
            >
              <Chip tone="brand">Verifying</Chip>
            </motion.span>
          )}
        </div>
        {!editing && (
          <Button
            variant="ghost"
            className="mt-3"
            onClick={() => setEditing(true)}
          >
            Change payout details
          </Button>
        )}
        <p className="mt-3 text-xs text-muted">
          We never show full numbers here. A change is confirmed by a small test
          deposit before the next payout uses it.
        </p>
      </Panel>

      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            <Panel aria-label="New payout details">
              <form onSubmit={submit} noValidate className="space-y-4">
                <Segmented
                  label="Payout method"
                  options={["Bank account", "UPI"] as const}
                  value={method}
                  onChange={(m) => (setMethod(m), setErrors({}))}
                />
                {method === "UPI" ? (
                  <Field
                    label="UPI ID"
                    autoFocus
                    autoComplete="off"
                    value={v.upi}
                    onChange={set("upi")}
                    error={errors.upi}
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Name on the account"
                      autoFocus
                      className="sm:col-span-2"
                      value={v.holder}
                      onChange={set("holder")}
                      error={errors.holder}
                    />
                    <Field
                      label="Account number"
                      inputMode="numeric"
                      autoComplete="off"
                      value={v.account}
                      onChange={set("account")}
                      error={errors.account}
                    />
                    <Field
                      label="Repeat account number"
                      inputMode="numeric"
                      autoComplete="off"
                      value={v.confirm}
                      onChange={set("confirm")}
                      error={errors.confirm}
                    />
                    <Field
                      label="IFSC"
                      autoComplete="off"
                      className="[&_input]:uppercase"
                      value={v.ifsc}
                      onChange={set("ifsc")}
                      error={errors.ifsc}
                    />
                  </div>
                )}
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1">
                    Save and verify
                  </Button>
                </div>
              </form>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────── availability ───────── */
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = [
  ["morning", "Morning", "7 to 11"],
  ["afternoon", "Afternoon", "12 to 5"],
  ["evening", "Evening", "6 to 9"],
  ["night", "Late", "9 to 11"],
] as const;

function Availability() {
  const toast = useToast();
  const [on, setOn] = useStored<string[]>("tutor-availability", [
    "Mon:evening",
    "Wed:evening",
    "Fri:evening",
    "Sat:night",
    "Sun:night",
    "Sat:morning",
  ]);
  const [away, setAway] = useStored<{ from: string; to: string }[]>(
    "tutor-time-off",
    [],
  );
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [err, setErr] = useState("");
  const flip = (k: string) =>
    setOn(on.includes(k) ? on.filter((x) => x !== k) : [...on, k]);
  return (
    <div className="space-y-4">
      <Panel aria-labelledby="av-h">
        <h2 id="av-h" className="text-lg font-extrabold">
          When you can teach
        </h2>
        <p className="text-sm text-muted">
          The batch planner warns you when a class falls outside these times.
          Times in IST. Saves on its own.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] border-separate border-spacing-1.5 text-center text-sm">
            <thead>
              <tr>
                <th scope="col" className="sr-only">
                  Time
                </th>
                {DAYS.map((d) => (
                  <th
                    key={d}
                    scope="col"
                    className="text-xs font-bold uppercase tracking-wider text-muted"
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map(([id, label, hours]) => (
                <tr key={id}>
                  <th scope="row" className="pr-2 text-left">
                    <span className="block font-bold">{label}</span>
                    <span className="block text-xs font-normal text-muted">
                      {hours}
                    </span>
                  </th>
                  {DAYS.map((d) => {
                    const k = `${d}:${id}`;
                    const yes = on.includes(k);
                    return (
                      <td key={k}>
                        <motion.button
                          whileTap={{ scale: 0.88 }}
                          onClick={() => flip(k)}
                          aria-pressed={yes}
                          aria-label={`${d} ${label}`}
                          className={`grid h-11 w-full place-items-center rounded-xl transition-colors ${yes ? "bg-press text-white" : "bg-white text-transparent hover:bg-violet-soft"}`}
                        >
                          <CheckIcon width={14} height={14} strokeWidth={3} />
                        </motion.button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel aria-labelledby="off-h">
        <h2 id="off-h" className="text-lg font-extrabold">
          Time off
        </h2>
        <p className="text-sm text-muted">
          We remind you to move classes that fall in these dates.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field
            label="From"
            type="date"
            value={from}
            onChange={(e) => (setFrom(e.target.value), setErr(""))}
          />
          <Field
            label="To"
            type="date"
            min={from}
            value={to}
            onChange={(e) => (setTo(e.target.value), setErr(""))}
            error={err}
          />
          <Button
            variant="dark"
            onClick={() => {
              if (!from || !to) return setErr("Pick both dates");
              if (to < from) return setErr("End must be after start");
              setAway([...away, { from, to }]);
              setFrom("");
              setTo("");
              toast({ tone: "success", text: "Time off added" });
            }}
          >
            Add
          </Button>
        </div>
        {away.length > 0 && (
          <ul className="mt-3 space-y-2">
            {away.map((a, i) => (
              <li
                key={`${a.from}-${i}`}
                className="flex items-center justify-between rounded-2xl bg-white px-4 py-2 text-sm"
              >
                <b>
                  {a.from} to {a.to}
                </b>
                <button
                  onClick={() => {
                    const before = away;
                    setAway(away.filter((_, j) => j !== i));
                    toast({
                      tone: "success",
                      text: "Removed",
                      action: { label: "Undo", run: () => setAway(before) },
                    });
                  }}
                  className="min-h-11 px-2 font-bold text-danger"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

/* ───────── notifications ───────── */
const T_TYPES: NotifType[] = [
  {
    id: "classes",
    label: "Class reminders",
    hint: "1 hour and 15 minutes before you teach",
  },
  {
    id: "enrollments",
    label: "New enrollments",
    hint: "When a student joins your batch",
  },
  {
    id: "doubts",
    label: "New doubts",
    hint: "Plus a nudge when one waits 20 hours",
  },
  {
    id: "submissions",
    label: "Assignment submissions",
    hint: "One summary when the deadline passes",
  },
  {
    id: "payouts",
    label: "Payouts",
    hint: "Email is always sent",
    lock: "Email",
  },
  {
    id: "digest",
    label: "Weekly batch digest",
    hint: "Attendance and scores, every Monday",
  },
];

/* ───────── 2FA ───────── */
function TwoFactor() {
  const toast = useToast();
  const [on, setOn] = useStored("tutor-2fa", false);
  const [step, setStep] = useState<"off" | "code" | "codes" | "disable">("off");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<string[]>([]);
  const verify = () => {
    if (!/^\d{6}$/.test(code)) return setErr("Enter the 6-digit code");
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (code !== DEMO.otp)
        return setErr("That code did not match. Try the newest one.");
      setCode("");
      if (step === "disable") {
        setOn(false);
        setStep("off");
        return toast({ tone: "success", text: "Two-step login turned off" });
      }
      setOn(true);
      setCodes(
        Array.from({ length: 6 }, () =>
          Math.random()
            .toString(36)
            .slice(2, 10)
            .toUpperCase()
            .replace(/(.{4})/, "$1-"),
        ),
      );
      setStep("codes");
    }, 600);
  };
  return (
    <Panel className="flex items-center gap-4" aria-label="Two-step login">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-soft text-violet-deep">
        <ShieldIcon width={18} height={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">Two-step login</span>
        <span className="block text-sm text-muted">
          {on
            ? "On. We text a code to your phone when you log in."
            : "Recommended. Protects your payouts."}
        </span>
      </span>
      <Toggle
        on={on}
        label="Two-step login"
        onChange={() => (
          setErr(""),
          setCode(""),
          setStep(on ? "disable" : "code")
        )}
      />

      <Dialog
        open={step === "code" || step === "disable"}
        onClose={() => setStep("off")}
        title={
          step === "disable"
            ? "Turn off two-step login?"
            : "Turn on two-step login"
        }
      >
        <p className="text-sm text-muted">
          We sent a 6-digit code to your phone ending 21. (Demo code: {DEMO.otp}
          )
        </p>
        <Field
          label="Code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          className="mt-3"
          value={code}
          onChange={(e) => (
            setCode(e.target.value.replace(/\D/g, "")),
            setErr("")
          )}
          error={err}
        />
        <Button
          className="mt-4 w-full"
          loading={busy}
          variant={step === "disable" ? "dark" : "primary"}
          onClick={verify}
        >
          {step === "disable" ? "Turn off" : "Verify and turn on"}
        </Button>
      </Dialog>
      <Dialog
        open={step === "codes"}
        onClose={() => setStep("off")}
        title="Save your backup codes"
      >
        <p className="text-sm text-muted">
          Each code works once if you lose your phone. Keep them somewhere safe.
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm">
          {codes.map((c) => (
            <li key={c} className="rounded-xl bg-app px-3 py-2 text-center">
              {c}
            </li>
          ))}
        </ul>
        <Button
          className="mt-4 w-full"
          onClick={() => (
            setStep("off"),
            toast({ tone: "success", text: "Two-step login is on" })
          )}
        >
          I saved them
        </Button>
      </Dialog>
    </Panel>
  );
}
