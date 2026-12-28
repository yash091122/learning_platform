"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { clearLock, clearSession, DEMO, DEMO_ACCOUNTS, LOCK_MS, MAX_ATTEMPTS, readLock, recordFailure, roleHome, safeNext, saveSession, wait } from "@/lib/mock-auth";
import { fieldErrors, forgotSchema, loginSchema, phoneSchema, resetSchema, signupSchema } from "@/lib/validation";
import { ArrowLeft, CheckIcon, LockIcon, MailIcon, PhoneIcon, UserIcon } from "../icons";
import { Button, ButtonLink, Checkbox, Field, PasswordField, StrengthMeter, useToast } from "../kit";
import { burstConfetti } from "../motion";
import { GlassField } from "./glass-field";
import { Progress, type Stage } from "./progress";
import { AuthHead, Blur, GoogleButton, OrDivider } from "./shell";

const withNext = (path: string, next: string | null) => (next ? `${path}${path.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}` : path);

/** Over once this page is left: Next keeps it, and it would still say welcome when you come back. */
function useStage() {
  const [stage, setStage] = useState<Stage>(null);
  useEffect(() => () => setStage(null), []);
  return [stage, setStage] as const;
}

function useGoogle(next: string | null, show: (s: Stage) => void) {
  const router = useRouter();
  return async () => {
    show({ lines: ["Opening Google…"] });
    await wait(900); // the API runs the OAuth redirect; this stands in for it
    router.push(safeNext(next, roleHome("student")));
  };
}

const LINK = "font-semibold text-ink underline underline-offset-2";

/* ═════════ A-01 Sign up: email, then who you are, then a password ═════════ */
const STEPS = [
  { note: "welcome aboard", title: "Create your account", sub: "Takes a minute. Your batch is waiting.", schema: signupSchema.pick({ email: true }) },
  { note: "nice to meet you", title: "Who’s joining?", sub: "Your name goes on your certificate.", schema: signupSchema.pick({ name: true, phone: true }) },
  { note: "last step", title: "Create your password", sub: "8+ characters with a letter and a number.", schema: signupSchema },
];

export function SignupForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [stage, setStage] = useStage();
  const google = useGoogle(next, setStage);
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ name: "", email: "", phone: "", password: "" });
  useEffect(() => () => setV((x) => ({ ...x, password: "" })), []); // not left behind for whoever presses Back
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [taken, setTaken] = useState(false);
  const field = (k: keyof typeof v) => ({
    name: k,
    value: v[k],
    error: errors[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setV((x) => ({ ...x, [k]: e.target.value }));
      setErrors((x) => ({ ...x, [k]: "" })); // said again, if it is still wrong, by the button
    },
  });
  const go = (to: number) => {
    setErrors({});
    setStep(to);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (stage) return;
    const parsed = STEPS[step].schema.safeParse({ ...v, terms });
    setTaken(false);
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setErrors(errs);
      e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`)?.focus();
      return;
    }
    if (step < STEPS.length - 1) return go(step + 1);
    const email = v.email.trim();
    setErrors({});
    const lines = ["Signing you up…", "Saving your details…", "Almost there…"];
    setStage({ lines });
    await wait(800); // POST /api/v1/auth/signup
    if (email.toLowerCase() === DEMO.takenEmail) {
      setStage(null);
      setStep(0);
      setTaken(true);
      setErrors({ email: "An account with this email already exists" });
      return;
    }
    const to = withNext(`/verify-email?email=${encodeURIComponent(email)}`, next);
    router.prefetch(to);
    setStage({ lines, welcome: "Your account is ready", confetti: true });
    await wait(1700);
    router.push(to);
  };

  const { note, title, sub } = STEPS[step];
  return (
    <>
      <Progress stage={stage} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} exit={{ opacity: 0, filter: "blur(6px)", transition: { duration: 0.2 } }}>
          <AuthHead note={note} title={title} sub={sub} />
          <div className="mx-auto max-w-[340px]">
            {step === 0 && (
              <Blur order={3}>
                <GoogleButton onClick={google} />
                <OrDivider />
              </Blur>
            )}
            <form noValidate onSubmit={submit}>
              <Blur order={step ? 3 : 4} className="space-y-2">
                {step === 0 && (
                  <>
                    <GlassField label="Email" type="email" Icon={MailIcon} autoComplete="email" autoFocus {...field("email")} next={{ label: "Continue with email" }} />
                    {taken && (
                      <p className="pl-5 text-sm">
                        <Link href={withNext(`/login?email=${encodeURIComponent(v.email)}`, next)} className={LINK}>
                          Log in instead
                        </Link>{" "}
                        or{" "}
                        <Link href="/forgot-password" className={LINK}>
                          reset your password
                        </Link>
                      </p>
                    )}
                  </>
                )}
                {step === 1 && (
                  <>
                    <GlassField label="Full name" Icon={UserIcon} autoComplete="name" autoFocus {...field("name")} />
                    <GlassField label="Mobile number" type="tel" Icon={PhoneIcon} inputMode="numeric" autoComplete="tel-national" prefix="+91" maxLength={10} {...field("phone")} next={{ label: "Continue" }} />
                  </>
                )}
                {step === 2 && (
                  <>
                    {/* tells a password manager whose password this is */}
                    <input type="email" name="username" autoComplete="username" value={v.email} readOnly hidden />
                    <GlassField label="Password" type="password" Icon={LockIcon} autoComplete="new-password" autoFocus {...field("password")} />
                    <div className="px-5">{v.password && <StrengthMeter value={v.password} />}</div>
                    <div className="px-1 py-4">
                      <Checkbox
                        checked={terms}
                        onChange={(on) => {
                          setTerms(on);
                          setErrors((x) => ({ ...x, terms: "" }));
                        }}
                        error={errors.terms}
                        label={
                          <>
                            I agree to the{" "}
                            <Link href="/terms" target="_blank" className={LINK}>
                              terms
                            </Link>{" "}
                            and{" "}
                            <Link href="/privacy" target="_blank" className={LINK}>
                              privacy policy
                            </Link>
                          </>
                        }
                      />
                    </div>
                    <Button type="submit" size="lg" className="w-full" arrow>
                      Create account
                    </Button>
                  </>
                )}
              </Blur>
            </form>
            <Blur order={step ? 4 : 5}>
              {step === 0 ? (
                <p className="mt-7 text-center text-sm text-ink/75">
                  Already have an account?{" "}
                  <Link href={withNext("/login", next)} className={LINK}>
                    Log in
                  </Link>
                </p>
              ) : (
                <div className="mt-4 flex items-center justify-between text-sm text-ink/75">
                  <button type="button" onClick={() => go(step - 1)} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 font-semibold transition-colors hover:text-ink">
                    <ArrowLeft width={16} height={16} /> Go back
                  </button>
                  <span className="pr-3">
                    Step {step + 1} of {STEPS.length}
                  </span>
                </div>
              )}
            </Blur>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

/* ═════════ A-02 Log in: email, then its password; or a code by SMS ═════════ */
export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next");
  const toast = useToast();
  const [stage, setStage] = useStage();
  const google = useGoogle(next, setStage);
  const [byPhone, setByPhone] = useState(params.get("tab") === "phone");
  const [asking, setAsking] = useState(!!params.get("email")); // for the password

  useEffect(() => {
    clearSession(); // opening the login page signs this device out (mock; the API clears its cookie)
    if (params.get("reset") === "1") toast({ tone: "success", text: "Password updated. Log in with the new one." });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Progress stage={stage} />
      <AuthHead note="good to see you" title="Log in" sub={next?.startsWith("/checkout") ? "Log in to continue to checkout. Your batch choice is saved." : "Pick up where you left off."} />
      <div className="mx-auto max-w-[340px]">
        <AnimatePresence initial={false}>
          {(byPhone || !asking) && (
            <motion.div key="google" exit={{ height: 0, opacity: 0, filter: "blur(6px)" }} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} transition={{ duration: 0.35, ease: "easeOut" }}>
              <Blur order={3}>
                <GoogleButton onClick={google} />
                <OrDivider />
              </Blur>
            </motion.div>
          )}
        </AnimatePresence>
        <Blur key={byPhone ? "phone" : "email"} order={byPhone ? 0 : 4}>
          {byPhone ? <PhoneLogin next={next} /> : <EmailLogin next={next} initialEmail={params.get("email") ?? ""} asking={asking} onAsk={() => setAsking(true)} show={setStage} />}
        </Blur>
        <Blur order={5} className="mt-3 text-center text-sm text-ink/75">
          <button type="button" onClick={() => setByPhone(!byPhone)} className="inline-flex min-h-11 items-center gap-2 rounded-pill px-4 font-semibold transition-colors hover:text-ink">
            {byPhone ? <MailIcon width={16} height={16} /> : <PhoneIcon width={16} height={16} />}
            {byPhone ? "Use email and password" : "Get a code by SMS instead"}
          </button>
          <p className="mt-2">
            New here?{" "}
            <Link href={withNext("/signup", next)} className={LINK}>
              Create an account
            </Link>
          </p>
          <p className="mt-6 text-xs leading-relaxed">
            Demo login: <b className="font-semibold">{DEMO.email}</b> / <b className="font-semibold">{DEMO.password}</b>
            <br />
            Tutor: <b className="font-semibold">tutor@demo.in</b> · Admin: <b className="font-semibold">admin@demo.in</b> (same password)
          </p>
        </Blur>
      </div>
    </>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [active]);
  return now;
}
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function EmailLogin({ next, initialEmail, asking, onAsk, show }: { next: string | null; initialEmail: string; asking: boolean; onAsk: () => void; show: (s: Stage) => void }) {
  const router = useRouter();
  const [v, setV] = useState({ email: initialEmail, password: "" });
  useEffect(() => () => setV((x) => ({ ...x, password: "" })), []); // not left behind for whoever presses Back
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [lockedUntil, setLockedUntil] = useState(0);
  const [busy, setBusy] = useState(false);
  const now = useNow(lockedUntil > 0);
  const locked = lockedUntil > 0 && (now === 0 || now < lockedUntil);

  useEffect(() => {
    const t = setTimeout(() => {
      const l = readLock();
      if (l.until > Date.now()) setLockedUntil(l.until);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: "" }));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (locked || busy) return;
    if (!asking) {
      const first = loginSchema.pick({ email: true }).safeParse(v);
      setErrors(first.success ? {} : fieldErrors(first.error));
      if (first.success) onAsk();
      return;
    }
    const parsed = loginSchema.safeParse(v);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setFormError("");
    setBusy(true);
    await wait(700); // POST /api/v1/auth/login
    setBusy(false);
    const account = DEMO_ACCOUNTS[parsed.data.email.toLowerCase()];
    if (account && parsed.data.password === DEMO.password) {
      clearLock();
      // which staff member is signed in (the API session carries this for real)
      saveSession({ email: parsed.data.email.toLowerCase(), role: account.role });
      if (account.role === "admin") localStorage.setItem("admin-staff", JSON.stringify(parsed.data.email.toLowerCase()));
      // a "next" link only applies inside the account's own area
      const to = account.role === "student" ? safeNext(next, account.home) : account.home;
      router.prefetch(to);
      show({ lines: [], welcome: "Good to have you back" }); // stays until the next page is there
      await wait(1300);
      router.push(to);
      return;
    }
    const l = recordFailure();
    if (l.until) {
      setLockedUntil(l.until);
      return;
    }
    const left = MAX_ATTEMPTS - l.fails;
    setFormError(`That email and password do not match. ${left} ${left === 1 ? "try" : "tries"} left before a 15-minute pause.`);
    setV((x) => ({ ...x, password: "" }));
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-2">
      <AnimatePresence>
        {(locked || formError) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto", x: [0, -6, 6, -3, 0] }}
            exit={{ opacity: 0, height: 0 }}
            role="alert"
            className={`overflow-hidden rounded-2xl p-3.5 text-sm font-semibold ${locked ? "bg-ink text-white" : "bg-danger/10 text-danger"}`}
          >
            {locked ? (
              <span className="flex items-center gap-2.5">
                <LockIcon width={18} height={18} className="shrink-0 text-brand" />
                Too many tries. For your safety, login is paused for {now ? mmss(lockedUntil - now) : `${LOCK_MS / 60000} minutes`}. You can reset your password meanwhile.
              </span>
            ) : (
              formError
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <GlassField label="Email" name="email" type="email" Icon={MailIcon} autoComplete="email" autoFocus={!asking} value={v.email} onChange={set("email")} error={errors.email} disabled={locked} next={asking ? undefined : { label: "Continue with email" }} />
      {asking && (
        <Blur>
          <GlassField label="Password" name="password" type="password" Icon={LockIcon} autoComplete="current-password" autoFocus value={v.password} onChange={set("password")} error={errors.password} disabled={locked} />
          <div className="mb-3 text-right">
            <Link href="/forgot-password" className="inline-flex min-h-11 items-center px-4 text-sm font-semibold text-brand-deep hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" size="lg" className="w-full" loading={busy} disabled={locked} arrow>
            Log in
          </Button>
        </Blur>
      )}
    </form>
  );
}

function PhoneLogin({ next }: { next: string | null }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const parsed = phoneSchema.safeParse({ phone });
        if (!parsed.success) return setError(fieldErrors(parsed.error).phone);
        setError("");
        setBusy(true);
        await wait(700); // POST /api/v1/auth/otp (rate-limited)
        router.push(withNext(`/verify-otp?phone=${parsed.data.phone}`, next));
      }}
    >
      <GlassField label="Mobile number" name="phone" type="tel" Icon={PhoneIcon} inputMode="numeric" autoComplete="tel-national" autoFocus prefix="+91" maxLength={10} value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "")); setError(""); }} error={error} hint="We will send a 6-digit code by SMS." next={{ label: "Send code", busy }} />
    </form>
  );
}

/* ═════════ A-03 Verify OTP ═════════ */
const OTP_TTL = 5 * 60 * 1000;
const RESEND_AFTER = 30 * 1000;
const OTP_MAX = 5;

export function OtpForm() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const phone = params.get("phone") ?? "";
  const next = params.get("next");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [sentAt, setSentAt] = useState(0);
  const [tries, setTries] = useState(0);
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle");
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const now = useNow(true);

  useEffect(() => {
    const t = setTimeout(() => setSentAt(Date.now()), 0);
    return () => clearTimeout(t);
  }, []);

  const ready = sentAt > 0 && now > 0;
  const expired = ready && now - sentAt > OTP_TTL;
  const resendIn = ready ? RESEND_AFTER - (now - sentAt) : RESEND_AFTER;
  const blocked = tries >= OTP_MAX;

  const check = async (code: string) => {
    if (expired || blocked) return;
    setState("busy");
    await wait(600); // POST /api/v1/auth/otp/verify
    if (code === DEMO.otp) {
      setState("ok");
      const r = boxes.current[2]?.getBoundingClientRect();
      if (r) burstConfetti(r.right, r.top, 30);
      await wait(700);
      router.push(safeNext(next, roleHome("student")));
      return;
    }
    const t = tries + 1;
    setTries(t);
    setState("idle");
    setError(t >= OTP_MAX ? "Too many wrong codes. Request a new one to try again." : `That code is not right. ${OTP_MAX - t} ${OTP_MAX - t === 1 ? "try" : "tries"} left.`);
    setDigits(Array(6).fill(""));
    boxes.current[0]?.focus();
  };

  const fill = (start: number, text: string) => {
    const chars = text.replace(/\D/g, "").slice(0, 6 - start).split("");
    if (!chars.length) return;
    const nextDigits = [...digits];
    chars.forEach((c, k) => (nextDigits[start + k] = c));
    setDigits(nextDigits);
    setError("");
    const pos = Math.min(start + chars.length, 5);
    boxes.current[pos]?.focus();
    if (nextDigits.every(Boolean)) check(nextDigits.join(""));
  };

  const resend = async () => {
    await wait(400); // POST /api/v1/auth/otp (rate-limited)
    setSentAt(Date.now());
    setTries(0);
    setError("");
    setDigits(Array(6).fill(""));
    boxes.current[0]?.focus();
    toast({ tone: "success", text: "New code sent" });
  };

  return (
    <>
      <AuthHead
        note="almost in"
        title="Enter the code"
        sub={
          <>
            Sent to <span className="font-bold text-ink">+91 {phone.replace(/(\d{5})(\d{5})/, "$1 $2")}</span>.{" "}
            <Link href={withNext("/login?tab=phone", next)} className="font-bold text-brand-deep underline underline-offset-2">
              Change number
            </Link>
          </>
        }
      />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (digits.every(Boolean)) check(digits.join(""));
        }}
      >
        <fieldset disabled={state !== "idle" || blocked || expired}>
          <legend className="sr-only">6-digit code</legend>
          <motion.div className="flex justify-between gap-2" animate={error ? { x: [0, -8, 8, -4, 0] } : {}} key={tries}>
            {digits.map((d, k) => (
              <motion.input
                key={k}
                ref={(el) => {
                  boxes.current[k] = el;
                }}
                autoFocus={k === 0}
                value={d}
                inputMode="numeric"
                autoComplete={k === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${k + 1}`}
                maxLength={6}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  if (!val) {
                    const nd = [...digits];
                    nd[k] = "";
                    setDigits(nd);
                    return;
                  }
                  // typing over a filled box gives two chars: keep the new one
                  fill(k, val.length === 2 && digits[k] ? (val[0] === digits[k] ? val[1] : val[0]) : val);
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  fill(0, e.clipboardData.getData("text"));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" && !digits[k] && k > 0) boxes.current[k - 1]?.focus();
                  if (e.key === "ArrowLeft" && k > 0) boxes.current[k - 1]?.focus();
                  if (e.key === "ArrowRight" && k < 5) boxes.current[k + 1]?.focus();
                }}
                animate={state === "ok" ? { scale: [1, 1.15, 1], backgroundColor: "var(--color-mint)" } : d ? { scale: [1, 1.08, 1] } : {}}
                transition={{ delay: state === "ok" ? k * 0.05 : 0 }}
                className={`h-14 w-full min-w-0 rounded-2xl border-[1.5px] bg-white text-center text-2xl font-extrabold outline-none transition-[border-color,box-shadow] focus:border-brand focus:shadow-[0_0_0_4px_var(--color-brand-soft)] sm:h-16 ${
                  error ? "border-danger" : d ? "border-ink" : "border-line"
                }`}
              />
            ))}
          </motion.div>
        </fieldset>
        <div className="mt-3 min-h-6 text-sm" aria-live="polite">
          {state === "ok" ? (
            <p className="flex items-center gap-1.5 font-bold text-success">
              <CheckIcon width={16} height={16} strokeWidth={3} /> Verified. Taking you in…
            </p>
          ) : expired ? (
            <p className="font-semibold text-danger">This code has expired. Request a new one.</p>
          ) : error ? (
            <p role="alert" className="font-semibold text-danger">
              {error}
            </p>
          ) : (
            <p className="text-muted">Code expires in {ready ? mmss(OTP_TTL - (now - sentAt)) : "5:00"}</p>
          )}
        </div>
        <Button type="submit" size="lg" className="mt-5 w-full" loading={state === "busy"} disabled={!digits.every(Boolean) || blocked || expired || state === "ok"}>
          Verify
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-ink/70">
        Didn’t get it?{" "}
        {resendIn > 0 && !expired && !blocked ? (
          <span className="font-semibold tabular-nums text-muted">Resend in {mmss(resendIn)}</span>
        ) : (
          <button onClick={resend} className="min-h-11 font-bold text-brand-deep underline underline-offset-2">
            Resend code
          </button>
        )}
      </p>
      <p className="mt-3 rounded-2xl bg-butter/40 p-3 text-center text-xs text-ink/75">
        Demo code: <span className="font-mono font-bold">{DEMO.otp}</span>
      </p>
    </>
  );
}

/* ═════════ A-04 Verify email ═════════ */
function StatusIcon({ tone, children }: { tone: "brand" | "success" | "danger"; children: ReactNode }) {
  const bg = { brand: "bg-brand-soft text-brand-deep", success: "bg-mint text-ink", danger: "bg-danger/10 text-danger" }[tone];
  return (
    <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} className={`mb-5 grid h-20 w-20 place-items-center rounded-[26px] ${bg}`}>
      {children}
    </motion.span>
  );
}

export function VerifyEmail() {
  const params = useSearchParams();
  const toast = useToast();
  const email = params.get("email") ?? "your email";
  const next = params.get("next");
  const token = params.get("token");
  const state = token === "expired" ? "expired" : token ? "verified" : "sent";
  const [cooldown, setCooldown] = useState(false);

  useEffect(() => {
    if (state !== "verified") return;
    const t = setTimeout(() => burstConfetti(window.innerWidth / 2, window.innerHeight / 3), 300);
    return () => clearTimeout(t);
  }, [state]);

  const resend = async () => {
    setCooldown(true);
    await wait(500); // POST /api/v1/auth/verify-email/resend
    toast({ tone: "success", text: "New link sent. Check your inbox." });
    setTimeout(() => setCooldown(false), 30_000);
  };

  if (state === "verified")
    return (
      <div className="text-center">
        <div className="flex justify-center">
          <StatusIcon tone="success">
            <CheckIcon width={36} height={36} strokeWidth={3} />
          </StatusIcon>
        </div>
        <AuthHead title="Email verified!" sub="Nice. Three quick questions and we will set up your dashboard." />
        <ButtonLink href={withNext("/onboarding", next)} size="lg" arrow className="w-full">
          Set up my account
        </ButtonLink>
      </div>
    );

  if (state === "expired")
    return (
      <div className="text-center">
        <div className="flex justify-center">
          <StatusIcon tone="danger">
            <MailIcon width={34} height={34} />
          </StatusIcon>
        </div>
        <AuthHead title="That link has expired" sub="Links last 24 hours. Get a fresh one below." />
        <Button size="lg" className="w-full" onClick={resend} disabled={cooldown}>
          {cooldown ? "Link sent ✓" : "Send a new link"}
        </Button>
      </div>
    );

  return (
    <div className="text-center">
      <div className="flex justify-center">
        <StatusIcon tone="brand">
          <motion.span animate={{ y: [0, -5, 0] }} transition={{ duration: 2, repeat: Infinity }}>
            <MailIcon width={34} height={34} />
          </motion.span>
        </StatusIcon>
      </div>
      <AuthHead
        note="one more step"
        title="Check your inbox"
        sub={
          <>
            We sent a link to <span className="font-bold text-ink">{email}</span>. Tap it to verify your account.
          </>
        }
      />
      <Button variant="dark" size="lg" className="w-full" onClick={resend} disabled={cooldown}>
        {cooldown ? "Sent ✓ (wait 30s to resend)" : "Resend email"}
      </Button>
      <p className="mt-5 text-sm text-ink/70">
        Wrong email?{" "}
        <Link href={withNext("/signup", next)} className="font-bold underline underline-offset-2">
          Go back
        </Link>
      </p>
      <p className="mt-4 text-xs text-muted">Not there? Check spam or promotions.</p>
      <Link href={withNext(`/verify-email?email=${encodeURIComponent(email)}&token=demo`, next)} className="mt-4 inline-block rounded-2xl bg-butter/40 px-3 py-2 text-xs font-semibold text-ink/75">
        Demo: open the link from the email →
      </Link>
    </div>
  );
}

/* ═════════ A-05 Forgot password ═════════ */
export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <AnimatePresence mode="wait">
      {sent ? (
        <motion.div key="sent" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center" role="status">
          <div className="flex justify-center">
            <StatusIcon tone="brand">
              <MailIcon width={34} height={34} />
            </StatusIcon>
          </div>
          {/* same message whether or not the account exists */}
          <AuthHead
            title="Check your email"
            sub={
              <>
                If an account exists for <span className="font-bold text-ink">{email}</span>, a reset link is on its way. It works once, for 30 minutes.
              </>
            }
          />
          <ButtonLink href="/login" variant="dark" className="w-full">
            Back to log in
          </ButtonLink>
          <Link href="/reset-password?token=demo" className="mt-4 inline-block rounded-2xl bg-butter/40 px-3 py-2 text-xs font-semibold text-ink/75">
            Demo: open the reset link →
          </Link>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          exit={{ opacity: 0, y: -10 }}
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const parsed = forgotSchema.safeParse({ email });
            if (!parsed.success) return setError(fieldErrors(parsed.error).email);
            setError("");
            setBusy(true);
            await wait(700); // POST /api/v1/auth/password/forgot (rate-limited)
            setBusy(false);
            setSent(true);
          }}
        >
          <AuthHead note="happens to everyone" title="Forgot your password?" sub="Enter your email and we will send a link to set a new one." />
          <Field label="Email" type="email" name="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <Button type="submit" size="lg" className="mt-5 w-full" loading={busy} arrow>
            Send reset link
          </Button>
          <p className="mt-6 text-center text-sm">
            <Link href="/login" className="font-bold underline underline-offset-2">
              Back to log in
            </Link>
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

/* ═════════ A-06 Reset password ═════════ */
export function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [v, setV] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const invalid = !token || token === "expired" || token === "used";

  if (invalid)
    return (
      <div className="text-center">
        <div className="flex justify-center">
          <StatusIcon tone="danger">
            <LockIcon width={32} height={32} />
          </StatusIcon>
        </div>
        <AuthHead title="This link no longer works" sub="Reset links work once and expire after 30 minutes. Ask for a new one, it only takes a moment." />
        <ButtonLink href="/forgot-password" size="lg" className="w-full">
          Get a new link
        </ButtonLink>
      </div>
    );

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const parsed = resetSchema.safeParse(v);
        if (!parsed.success) return setErrors(fieldErrors(parsed.error));
        setErrors({});
        setBusy(true);
        await wait(800); // POST /api/v1/auth/password/reset (token checked and burned server-side)
        router.push("/login?reset=1");
      }}
      className="space-y-4"
    >
      <AuthHead note="fresh start" title="Set a new password" sub="Pick something you have not used here before." />
      <PasswordField label="New password" name="password" autoComplete="new-password" autoFocus meter value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} error={errors.password} />
      <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} error={errors.confirm} />
      <Button type="submit" size="lg" className="w-full" loading={busy} arrow>
        Save password
      </Button>
    </form>
  );
}
