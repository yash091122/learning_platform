"use client";

/* SH-08 Install app prompt (P2): after a few visits on a phone or tablet, explain Add to Home Screen.
   Uses the browser's own install dialog where it exists (Chrome, Edge, Samsung); iPhone gets the Share steps. */

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { CloseIcon, ShareIcon } from "./icons";
import { PhoneTile } from "./illustrations";
import { Button } from "./kit";

const VISITS = "install-visits";
const SNOOZE = "install-snooze";
const MIN_VISITS = 3;
const SNOOZE_DAYS = 14;

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type Mode = "native" | "ios" | "manual";

function countVisit() {
  if (sessionStorage.getItem(VISITS))
    return Number(localStorage.getItem(VISITS) ?? 0);
  sessionStorage.setItem(VISITS, "1");
  const n = Number(localStorage.getItem(VISITS) ?? 0) + 1;
  localStorage.setItem(VISITS, String(n));
  return n;
}

const installed = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function InstallPrompt() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    const visits = countVisit();
    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep the browser's mini-bar away; we ask at a calmer moment
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => setMode(null);
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    const t = setTimeout(() => {
      const snoozed = Number(localStorage.getItem(SNOOZE) ?? 0) > Date.now();
      const phone = matchMedia("(max-width: 1023px)").matches;
      if (visits < MIN_VISITS || snoozed || !phone || installed()) return;
      setMode(/iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : "manual");
    }, 4000);
    return () => {
      clearTimeout(t);
      removeEventListener("beforeinstallprompt", onPrompt);
      removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const notNow = () => {
    localStorage.setItem(SNOOZE, String(Date.now() + SNOOZE_DAYS * 86_400_000));
    setMode(null);
  };
  const install = async () => {
    if (!evt) return setSteps(true);
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    setEvt(null);
    if (outcome === "accepted") setMode(null);
  };
  const shown: Mode | null = mode && evt && mode !== "ios" ? "native" : mode;

  return (
    <AnimatePresence>
      {shown && (
        <motion.aside
          role="dialog"
          aria-labelledby="install-title"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
          className="fixed inset-x-3 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-[28px] border-[1.5px] border-violet-deep bg-violet-soft p-4 shadow-soft lg:hidden"
        >
          <button
            onClick={notNow}
            aria-label="Close"
            className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full text-ink/60 hover:bg-white/70 hover:text-ink"
          >
            <CloseIcon width={16} height={16} />
          </button>
          <div className="flex gap-3 pr-8">
            <PhoneTile className="w-12 shrink-0 -rotate-6" />
            <div className="min-w-0">
              <p id="install-title" className="font-extrabold">
                Add the app to your home screen
              </p>
              <p className="mt-0.5 text-sm text-ink/70">
                Open classes in one tap, full screen, no app store needed.
              </p>
            </div>
          </div>
          <AnimatePresence initial={false}>
            {(shown === "ios" || steps) && (
              <motion.ol
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mt-3 space-y-1.5 overflow-hidden text-sm"
              >
                {(shown === "ios"
                  ? [
                      <>
                        Tap{" "}
                        <ShareIcon
                          width={15}
                          height={15}
                          className="inline align-[-2px]"
                          aria-label="Share"
                        />{" "}
                        Share in the browser bar
                      </>,
                      <>Scroll down and tap Add to Home Screen</>,
                      <>Tap Add</>,
                    ]
                  : [
                      <>Open the browser menu (⋮ or ⋯)</>,
                      <>Tap Install app or Add to Home screen</>,
                      <>Tap Install</>,
                    ]
                ).map((s, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </motion.ol>
            )}
          </AnimatePresence>
          <div className="mt-3 flex gap-2">
            {shown !== "ios" && !steps && (
              <Button className="flex-1" onClick={install}>
                {shown === "native" ? "Install" : "Show me how"}
              </Button>
            )}
            <Button variant="ghost" className="flex-1" onClick={notNow}>
              Not now
            </Button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
