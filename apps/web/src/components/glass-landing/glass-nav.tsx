"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/icons";
import { BRAND, PUBLIC_NAV } from "@/lib/site";
import { GlassLayer } from "./glass-layer";
import s from "./glass.module.css";

const LINK = "flex min-h-11 items-center whitespace-nowrap rounded-full px-3 font-semibold sm:px-4 text-ink transition-colors hover:bg-white/50";

export function GlassNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="sticky top-4 z-20 mx-auto w-full max-w-[1040px]">
      <nav aria-label="Main" className={`${s.host} flex min-h-16 items-center justify-between gap-2 px-3`}>
        <GlassLayer />
        <Link href="/" className={`${LINK} gap-2 text-lg font-extrabold`}><BrandMark className="h-8 w-8" />{BRAND}</Link>
        <ul className="hidden items-center lg:flex">
          {PUBLIC_NAV.map(({ href, label }) => <li key={href}><Link href={href} className={LINK}>{label}</Link></li>)}
        </ul>
        <div className="flex items-center">
          <Link href="/login" className={LINK}>Log in</Link>
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="glass-menu" onClick={() => setOpen(!open)} className={`${LINK} lg:hidden`}>
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </nav>
      <div id="glass-menu" hidden={!open} className="absolute inset-x-0 top-full pt-5 lg:hidden">
        {open && (
          <div className={`${s.host} p-3`}>
            <GlassLayer radius={28} />
            <ul>
              {PUBLIC_NAV.map(({ href, label }) => <li key={href}><Link href={href} className={LINK}>{label}</Link></li>)}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}

export function GlassButtonLink({ href, tone = "peach", children }: { href: string; tone?: "clear" | "peach"; children: React.ReactNode }) {
  return (
    <Link href={href} className={`${s.host} inline-flex min-h-14 items-center rounded-full px-8 text-lg font-bold text-ink`}>
      <GlassLayer tone={tone} />
      <span>{children}</span>
    </Link>
  );
}
