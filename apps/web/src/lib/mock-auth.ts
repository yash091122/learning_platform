/* Front-end stand-ins for the auth API (Part B UI only).
   The NestJS API owns the real rules: password checks, lockouts, OTP limits and roles.
   Nothing here is trusted for access; it only lets the screens be clicked through. */

export const DEMO = { email: "student@demo.in", password: "Demo@1234", otp: "123456", takenEmail: "taken@example.com" };

export type Role = "student" | "tutor" | "admin";
/* Demo accounts (same password). A tutor whose application is pending only sees /tutor/pending. */
export const DEMO_ACCOUNTS: Record<string, { role: Role; home: string }> = {
  [DEMO.email]: { role: "student", home: "/dashboard" },
  "tutor@demo.in": { role: "tutor", home: "/tutor" },
  "pending@demo.in": { role: "tutor", home: "/tutor/pending" },
  "admin@demo.in": { role: "admin", home: "/admin" }, // owner: every admin screen
  "support@demo.in": { role: "admin", home: "/admin" }, // support agent: fewer screens
};
export const roleHome = (role: Role) => ({ student: "/dashboard", tutor: "/tutor", admin: "/admin" })[role];

/* Only same-site relative paths are allowed as a post-login redirect */
export function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* Login lockout: 5 failures → 15 minutes. The API enforces this per account and IP. */
const LOCK_KEY = "auth-lock";
export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 15 * 60 * 1000;
type LockState = { fails: number; until: number };

export function readLock(): LockState {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY) ?? "") as LockState;
  } catch {
    return { fails: 0, until: 0 };
  }
}
export function recordFailure(): LockState {
  const cur = readLock();
  const fails = cur.until && cur.until < Date.now() ? 1 : cur.fails + 1;
  const next = { fails, until: fails >= MAX_ATTEMPTS ? Date.now() + LOCK_MS : 0 };
  localStorage.setItem(LOCK_KEY, JSON.stringify(next));
  return next;
}
export const clearLock = () => localStorage.removeItem(LOCK_KEY);

/* Onboarding progress, saved after every step */
const ONBOARD_KEY = "onboarding";
export type Onboarding = {
  step: number;
  college: string;
  branch: string;
  year: string;
  targets: string[];
  goal: string;
  slot: string;
  notify: { email: boolean; whatsapp: boolean; push: boolean };
};
export const EMPTY_ONBOARDING: Onboarding = {
  step: 0,
  college: "",
  branch: "",
  year: "",
  targets: [],
  goal: "",
  slot: "",
  notify: { email: true, whatsapp: true, push: false },
};
export function readOnboarding(): Onboarding {
  try {
    return { ...EMPTY_ONBOARDING, ...(JSON.parse(localStorage.getItem(ONBOARD_KEY) ?? "") as Partial<Onboarding>) };
  } catch {
    return EMPTY_ONBOARDING;
  }
}
export const saveOnboarding = (o: Onboarding) => localStorage.setItem(ONBOARD_KEY, JSON.stringify(o));

/* Who is signed in on this device. The API session (httpOnly cookie) replaces this;
   it only drives the "wrong area" screen (SH-03) and Switch account. */
export const SESSION_KEY = "session";
export type Session = { email: string; role: Role } | null;
export const saveSession = (s: Session) => localStorage.setItem(SESSION_KEY, JSON.stringify(s));
export const clearSession = () => localStorage.removeItem(SESSION_KEY);
