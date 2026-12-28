"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { ArrowLeft, GoogleIcon } from "../icons";
import { Button } from "../kit";
import { Logo } from "../site/shell";

/* One quiet column on soft shapes that drift (after 21st.dev/@jahed/components/sign-up, in our colours). No card. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden data-glass-skip className="auth-air pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="auth-page relative flex min-h-dvh flex-col overflow-x-clip px-5 py-5 sm:px-8">
        <header className="relative flex items-center justify-between md:justify-center">
          <Logo />
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-sm font-semibold text-ink/75 transition-colors hover:bg-white/60 hover:text-ink md:absolute md:left-0">
            <ArrowLeft width={16} height={16} /> Back to site
          </Link>
        </header>
        <main id="main" className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>
        <p className="text-center text-xs text-ink/75">
          Protected by rate limits and encryption ·{" "}
          <Link href="/privacy" className="underline-offset-2 hover:underline">
            Privacy
          </Link>
        </p>
      </div>
    </>
  );
}

/* ───────── small shared pieces ───────── */
/** Comes in out of a blur, one after the other by `order`. */
export function Blur({ order = 0, className, children }: { order?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
      // no filter is left behind: glass inside it could not see the page
      animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
      transition={{ duration: 0.5, ease: "easeOut", delay: 0.05 + order * 0.09 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AuthHead({ note, title, sub }: { note?: string; title: string; sub?: ReactNode }) {
  return (
    <div className="mb-7 text-center">
      {note && (
        <Blur>
          <p className="text-[15px] font-semibold text-brand-deep">{note}</p>
        </Blur>
      )}
      <Blur order={1}>
        <h1 className="mx-auto mt-2 text-balance text-[clamp(2.1rem,1.5rem+2.4vw,3.5rem)] leading-[1.04] md:-mx-24">{title}</h1>
      </Blur>
      {sub && (
        <Blur order={2}>
          <p className="mt-3 text-balance text-base text-ink/75">{sub}</p>
        </Blur>
      )}
    </div>
  );
}

export function GoogleButton({ onClick, loading }: { onClick: () => void; loading?: boolean }) {
  return (
    <Button type="button" variant="ghost" className="w-full !bg-white" onClick={onClick} loading={loading}>
      <GoogleIcon width={20} height={20} /> Continue with Google
    </Button>
  );
}

export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-ink/75" role="separator">
      <span className="h-px flex-1 bg-ink/15" /> or <span className="h-px flex-1 bg-ink/15" />
    </div>
  );
}

export function AuthSkeleton() {
  return (
    <div className="mx-auto max-w-[340px] space-y-5" aria-busy="true" aria-label="Loading">
      <div className="skeleton mx-auto h-12 w-4/5 rounded-pill" />
      <div className="skeleton h-12 rounded-pill" />
      <div className="skeleton h-14 rounded-pill" />
    </div>
  );
}
