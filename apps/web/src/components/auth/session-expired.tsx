"use client";

/* A-08: session expired. Opens when the API client fires "auth:expired" (on a 401),
   or with ?session=expired for testing. Logging in here keeps the current page as it is. */

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEMO, wait } from "@/lib/mock-auth";
import { fieldErrors, loginSchema } from "@/lib/validation";
import { Button, Dialog, Field, PasswordField, useToast } from "../kit";

export const SESSION_EXPIRED_EVENT = "auth:expired";

export function SessionExpired() {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(SESSION_EXPIRED_EVENT, show);
    const t = setTimeout(() => new URLSearchParams(location.search).get("session") === "expired" && show(), 0);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, show);
      clearTimeout(t);
    };
  }, []);

  const clearFlag = () => {
    const url = new URL(location.href);
    url.searchParams.delete("session");
    history.replaceState(null, "", url);
  };

  const leave = () => {
    clearFlag();
    router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
  };

  return (
    <Dialog open={open} onClose={leave} title="You were logged out">
      <p className="-mt-2 mb-5 text-[15px] text-ink/70">For your safety we end sessions after a while. Log in again and you will stay right on this page.</p>
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const parsed = loginSchema.safeParse(v);
          if (!parsed.success) return setErrors(fieldErrors(parsed.error));
          setBusy(true);
          await wait(700); // POST /api/v1/auth/login, then retry the failed request
          setBusy(false);
          if (parsed.data.email.toLowerCase() !== DEMO.email || parsed.data.password !== DEMO.password) {
            setErrors({ password: "That email and password do not match" });
            return;
          }
          setErrors({});
          clearFlag();
          setOpen(false);
          toast({ tone: "success", text: "Welcome back. Nothing was lost." });
        }}
      >
        <Field label="Email" name="email" type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} error={errors.email} />
        <PasswordField label="Password" name="password" autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} error={errors.password} />
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Log in and continue
        </Button>
        <button type="button" onClick={leave} className="block min-h-11 w-full text-center text-sm font-bold text-muted hover:text-ink">
          Use a different account
        </button>
      </form>
    </Dialog>
  );
}
