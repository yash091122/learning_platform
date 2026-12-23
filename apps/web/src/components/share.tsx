"use client";

/* SH-06 Share sheet: preview card, copy link, WhatsApp, LinkedIn, X (and the phone's own share menu where there is one).
   A dialog on desktop, a bottom sheet on mobile. */

import { AnimatePresence, motion } from "motion/react";
import { useState, type ComponentType, type SVGProps } from "react";
import { BRAND } from "@/lib/site";
import {
  BoltIcon,
  CheckIcon,
  LinkedInIcon,
  LinkIcon,
  ShareIcon,
  WhatsAppIcon,
  XIcon,
} from "./icons";
import { Dialog, useToast } from "./kit";

export type ShareCard = {
  eyebrow: string;
  title: string;
  sub?: string;
  tone?: "peach" | "violet" | "dark";
};
const TONE = {
  peach: "bg-brand text-ink",
  violet: "bg-violet text-white",
  dark: "bg-ink text-white",
};
const enc = encodeURIComponent;

export function ShareSheet({
  open,
  onClose,
  path,
  text,
  card,
}: {
  open: boolean;
  onClose: () => void;
  path: string;
  text: string;
  card: ShareCard;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const url = /^https?:/.test(path)
    ? path
    : typeof window === "undefined"
      ? path
      : `${location.origin}${path}`;
  const host = url.replace(/^https?:\/\//, "").split("/")[0];
  const native = typeof navigator !== "undefined" && "share" in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        tone: "error",
        text: "Could not copy. Select the link to copy it.",
      });
    }
  };
  const targets: {
    label: string;
    href: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
    tone: string;
  }[] = [
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${enc(`${text} ${url}`)}`,
      Icon: WhatsAppIcon,
      tone: "bg-mint",
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
      Icon: LinkedInIcon,
      tone: "bg-sky",
    },
    {
      label: "X",
      href: `https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`,
      Icon: XIcon,
      tone: "bg-ink text-white",
    },
  ];

  return (
    <Dialog open={open} onClose={onClose} title="Share">
      {/* preview: roughly what the link unfurls to */}
      <motion.div
        initial={{ opacity: 0, y: 10, rotate: -1 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        className="overflow-hidden rounded-[24px] border-[1.5px] border-line bg-white"
      >
        <div
          className={`relative isolate overflow-hidden p-5 ${TONE[card.tone ?? "peach"]}`}
        >
          <span
            aria-hidden
            className="absolute -right-8 -top-10 -z-10 h-32 w-32 rounded-full bg-white/20"
          />
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-80">
            <span className="grid h-6 w-6 place-items-center rounded-lg bg-white/30">
              <BoltIcon width={13} height={13} />
            </span>
            {card.eyebrow}
          </span>
          <p className="mt-2 text-xl font-extrabold leading-tight">
            {card.title}
          </p>
        </div>
        <p className="truncate px-5 py-3 text-sm">
          <span className="font-semibold">{host || BRAND}</span>
          {card.sub && <span className="text-muted"> · {card.sub}</span>}
        </p>
      </motion.div>

      <ul className="mt-5 grid grid-cols-4 gap-2">
        {targets.map(({ label, href, Icon, tone }, i) => (
          <motion.li
            key={label}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 18,
              delay: 0.08 + i * 0.05,
            }}
          >
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setTimeout(onClose, 300)}
              className="group flex flex-col items-center gap-1.5 rounded-2xl py-1 text-xs font-bold"
            >
              <span
                className={`grid h-14 w-14 place-items-center rounded-full transition-transform group-hover:-translate-y-1 group-active:scale-90 ${tone}`}
              >
                <Icon width={22} height={22} />
              </span>
              {label}
            </a>
          </motion.li>
        ))}
        <motion.li
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 18,
            delay: 0.23,
          }}
        >
          <button
            onClick={() =>
              native
                ? navigator
                    .share({ title: card.title, text, url })
                    .catch(() => {})
                : copy()
            }
            className="group flex w-full flex-col items-center gap-1.5 rounded-2xl py-1 text-xs font-bold"
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand-deep transition-transform group-hover:-translate-y-1 group-active:scale-90">
              {native ? (
                <ShareIcon width={20} height={20} />
              ) : (
                <LinkIcon width={20} height={20} />
              )}
            </span>
            {native ? "More" : "Copy"}
          </button>
        </motion.li>
      </ul>

      <div className="mt-5 flex items-center gap-2 rounded-pill border-[1.5px] border-line bg-white p-1.5 pl-4">
        <label htmlFor="share-url" className="sr-only">
          Link
        </label>
        <input
          id="share-url"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          className="min-h-10 min-w-0 flex-1 bg-transparent text-sm text-muted outline-none"
        />
        <button
          data-autofocus
          onClick={copy}
          className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 overflow-hidden rounded-pill px-5 text-sm font-bold transition-colors ${copied ? "bg-mint text-ink" : "bg-ink text-white"}`}
          aria-live="polite"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={String(copied)}
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              className="inline-flex items-center gap-1.5"
            >
              {copied ? (
                <>
                  <CheckIcon width={14} height={14} strokeWidth={3} /> Copied
                </>
              ) : (
                "Copy link"
              )}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </Dialog>
  );
}
