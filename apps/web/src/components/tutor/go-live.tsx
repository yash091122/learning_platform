"use client";

/* T-08 Go Live setup: class info, stream setup (browser or OBS), pre-checks, backup link, then Start class. */

import { Liquid } from "../liquid-glass";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { batchCourse, canGoLive, getTBatch, sessionStart, type TSession } from "@/lib/tutor";
import { useNow, useStored } from "@/lib/use-now";
import { CheckIcon, ClockIcon, EyeIcon, EyeOffIcon, UsersIcon, VideoIcon, WifiOffIcon } from "../icons";
import { Button, Dialog, Field, SelectField, TextArea, useToast } from "../kit";
import { RollingDigits } from "../motion";
import { Segmented } from "../ui";
import { PageHead, Panel } from "../student/kit";
import { useSessionEdits } from "./course-store";
import { battery, speedTest, useCamera, useMicLevel } from "./media";
import { when } from "./kit";

export type StreamMode = "Browser" | "OBS";
const MATERIALS = ["Slides uploaded", "Practice list shared", "Homework ready to post"];
const SERVER = "rtmps://live.example-stream.net:443/live";

export function GoLiveSetup({ s }: { s: TSession }) {
  const router = useRouter();
  const toast = useToast();
  const now = useNow(1000);
  const b = getTBatch(s.batchId)!;
  const { edit } = useSessionEdits();
  const [mode, setMode] = useStored<StreamMode>("stream-mode", "Browser");
  const [ready, setReady] = useStored<string[]>(`ready-${s.id}`, s.materials ? MATERIALS.slice(0, s.materials) : []);
  const [backup, setBackup] = useStored(`backup-${s.id}`, "");
  const [testing, setTesting] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [cancel, setCancel] = useState(false);
  const cam = useCamera();
  const level = useMicLevel(cam.stream);
  const [heard, setHeard] = useState(false);
  const [net, setNet] = useState<{ ms: number; mbps?: number } | null>(null);
  const [bat, setBat] = useState<{ level: number; charging: boolean } | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video.current) video.current.srcObject = cam.stream;
  }, [cam.stream]);
  useEffect(() => {
    if (level > 0.15 && !heard) {
      const t = setTimeout(() => setHeard(true), 0);
      return () => clearTimeout(t);
    }
  }, [level, heard]);
  useEffect(() => {
    let off = false;
    void speedTest().then((r) => !off && setNet(r)).catch(() => !off && setNet({ ms: 9999 }));
    void battery().then((r) => !off && setBat(r));
    return () => {
      off = true;
    };
  }, []);

  const start = now ? sessionStart(s, now) : 0;
  const until = start - now;
  const open = now > 0 && canGoLive(s, now);
  const netOk = net ? net.ms < 400 && (net.mbps === undefined || net.mbps >= 3) : false;
  const lowBattery = bat && !bat.charging && bat.level < 0.3;
  const camOk = mode === "OBS" || !!cam.stream;
  const micOk = mode === "OBS" || heard;
  const backupErr = backup && !/^https:\/\/\S+\.\S+/.test(backup) ? "Use a full https:// link" : undefined;
  const checks = [
    { label: mode === "OBS" ? "Stream from OBS" : "Camera on", ok: camOk },
    { label: mode === "OBS" ? "Audio from OBS" : heard ? "Mic is working" : "Say something to test your mic", ok: micOk },
    { label: net ? `Connection ${net.ms} ms${net.mbps ? ` · about ${net.mbps} Mbps` : ""}` : "Checking connection…", ok: netOk },
  ];
  const hms = until > 0 ? [Math.floor(until / 3600e3), Math.floor((until % 3600e3) / 60e3), Math.floor((until % 60e3) / 1000)].map((n) => String(n).padStart(2, "0")).join(":") : "";

  const goLive = () => {
    cam.stop();
    setConfirm(false);
    toast({ tone: "success", text: `You are live. ${b.seatsFilled} students were notified.` });
    router.push(`/tutor/live/${s.id}`);
  };

  return (
    <>
      <PageHead title="" back={{ href: `/tutor/batches/${b.id}`, label: b.name }} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-4">
          {/* class info */}
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-card bg-ink p-6 text-white">
            <p className="text-sm font-semibold text-brand">
              {batchCourse(b).title} · Class #{s.n}
            </p>
            <h1 className="mt-1 text-[clamp(1.5rem,1.2rem+1.2vw,2.2rem)] font-extrabold leading-tight tracking-tight">{s.topic || "Topic not set"}</h1>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon width={15} height={15} /> {now ? when(start) : s.time} · {s.durationMin} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UsersIcon width={15} height={15} /> {b.seatsFilled} students enrolled
              </span>
            </p>
            {until > 0 && (
              <p className="mt-4 text-sm text-white/70">
                Starts in <b className="text-2xl text-white tabular-nums">{hms && <RollingDigits value={hms} />}</b>
              </p>
            )}
          </motion.section>

          {/* stream setup */}
          <Panel aria-labelledby="setup">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="setup" className="text-lg font-extrabold">
                Stream setup
              </h2>
              <div className="w-64">
                <Segmented label="How you stream" options={["Browser", "OBS"] as const} value={mode} onChange={setMode} />
              </div>
            </div>
            <AnimatePresence mode="wait">
              {mode === "Browser" ? (
                <motion.div key="b" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 space-y-4">
                  <div className="relative grid min-h-60 overflow-hidden rounded-3xl bg-ink sm:aspect-video">
                    <video ref={video} autoPlay muted playsInline className={`h-full w-full -scale-x-100 object-cover ${cam.stream ? "" : "hidden"}`} />
                    {!cam.stream && (
                      <div className="grid place-items-center p-6 text-center text-white sm:absolute sm:inset-0">
                        <div>
                          <VideoIcon width={36} height={36} className="mx-auto opacity-70" />
                          <p className="mt-3 font-bold">{cam.error === "denied" ? "Camera and mic are blocked" : cam.error === "missing" ? "No camera or mic found" : cam.error === "unsupported" ? "This browser cannot stream" : "Preview your camera"}</p>
                          <p className="mt-1 text-sm text-white/60">{cam.error === "denied" ? "Allow access from the lock icon in the address bar, then try again." : cam.error ? "Plug one in, or use OBS instead." : "Only you can see this preview."}</p>
                          <Button className="mt-4" onClick={() => cam.start()}>
                            {cam.error ? "Try again" : "Turn on camera"}
                          </Button>
                        </div>
                      </div>
                    )}
                    {testing && cam.stream && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-pill bg-violet-deep px-3 py-1 text-xs font-extrabold text-white">
                        <EyeIcon width={13} height={13} /> Private test stream
                      </span>
                    )}
                    {cam.stream && (
                      <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-pill bg-ink/60 px-3 py-2 backdrop-blur" aria-label="Mic level">
                        <span className="text-xs font-bold text-white">Mic</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-pill bg-white/20">
                          <motion.span className="block h-full rounded-pill bg-success" animate={{ width: `${level * 100}%` }} transition={{ duration: 0.08 }} />
                        </span>
                      </div>
                    )}
                  </div>
                  {cam.stream && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <SelectField label="Camera" options={cam.devices.cams.map((d, i) => d.label || `Camera ${i + 1}`)} onChange={(e) => cam.start(cam.devices.cams[e.target.selectedIndex]?.deviceId)} />
                      <SelectField label="Microphone" options={cam.devices.mics.map((d, i) => d.label || `Microphone ${i + 1}`)} onChange={(e) => cam.start(undefined, cam.devices.mics[e.target.selectedIndex]?.deviceId)} />
                    </div>
                  )}
                  <p className="text-xs text-muted">You can share your screen or a window from the control room once you are live.</p>
                </motion.div>
              ) : (
                <motion.div key="o" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 space-y-4">
                  <CopyRow label="Server" value={SERVER} />
                  <CopyRow label="Stream key" value={`sk_${s.id.replace(/-/g, "")}_7f3a9c2e`} secret />
                  <ol className="space-y-2 rounded-2xl bg-app p-4 text-sm">
                    {["In OBS, open Settings → Stream.", "Choose Custom, paste the Server and Stream key.", "Output: 1080p or 720p, 30 fps, about 4,500 kbps.", "Press Start Streaming in OBS, then Start class here."].map((t, i) => (
                      <li key={t} className="flex gap-3">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-extrabold text-white">{i + 1}</span>
                        {t}
                      </li>
                    ))}
                  </ol>
                  <p className="text-xs text-muted">Keep the key secret. Anyone with it can stream into your class.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </Panel>

          <Panel className="space-y-2">
            <h2 className="text-lg font-extrabold">Backup link</h2>
            <Field label="Spare meeting link, in case the stream fails" type="url" placeholder="https://" value={backup} onChange={(e) => setBackup(e.target.value.trim())} error={backupErr} hint="Students only see it if you share it from the control room." />
          </Panel>
        </div>

        {/* right column: checks and actions */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <Panel aria-labelledby="pre">
            <h2 id="pre" className="font-extrabold">
              Pre-check
            </h2>
            <ul className="mt-3 space-y-2">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-3 text-sm">
                  <motion.span animate={c.ok ? { scale: [1, 1.3, 1] } : {}} className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${c.ok ? "bg-success text-white" : "bg-ink/10 text-muted"}`}>
                    {c.ok ? <CheckIcon width={13} height={13} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                  </motion.span>
                  <span className={c.ok ? "" : "text-muted"}>{c.label}</span>
                </li>
              ))}
              {net && !netOk && (
                <li className="flex items-start gap-2 rounded-2xl bg-butter/40 p-3 text-sm">
                  <WifiOffIcon width={16} height={16} className="mt-0.5 shrink-0" /> Your connection looks slow. Use a cable or sit closer to the router.
                </li>
              )}
              {lowBattery && <li className="rounded-2xl bg-butter/40 p-3 text-sm">Battery is at {Math.round(bat!.level * 100)}%. Plug in your laptop before you start.</li>}
            </ul>
          </Panel>
          <Panel aria-labelledby="mats">
            <h2 id="mats" className="font-extrabold">
              Materials
            </h2>
            <ul className="mt-2 space-y-1">
              {MATERIALS.map((m) => {
                const on = ready.includes(m);
                return (
                  <li key={m}>
                    <button onClick={() => setReady(on ? ready.filter((x) => x !== m) : [...ready, m])} aria-pressed={on} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left text-sm hover:bg-white">
                      <span className={`grid h-6 w-6 place-items-center rounded-md ${on ? "bg-ink text-brand" : "border-[1.5px] border-line bg-white"}`}>{on && <CheckIcon width={13} height={13} strokeWidth={3} />}</span>
                      {m}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <div className="space-y-2">
            {mode === "Browser" && (
              <Button variant="ghost" className="w-full" disabled={!cam.stream} onClick={() => (setTesting(!testing), toast({ tone: "info", text: testing ? "Test stream stopped" : "Test stream on. Only you can see it." }))}>
                {testing ? "Stop test stream" : "Test stream (private)"}
              </Button>
            )}
            <Button
              className={`w-full ${open ? "!bg-live !text-white" : ""}`}
              disabled={!open}
              onClick={() => setConfirm(true)}
              title={open ? undefined : "Opens 15 minutes before the class"}
            >
              {open ? "Start class" : until > 0 ? "Start opens 15 min before" : "This class is over"}
            </Button>
            <button onClick={() => setCancel(true)} className="min-h-11 w-full rounded-pill text-sm font-bold text-danger hover:bg-danger/10">
              Cancel class
            </button>
          </div>
        </div>
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Start the class?">
        <p className="text-muted">
          The class goes live and all {b.seatsFilled} students get a notification. Recording starts automatically.
        </p>
        {checks.some((c) => !c.ok) && <p className="mt-3 rounded-2xl bg-butter/40 p-3 text-sm">Some checks are not green yet. You can still start.</p>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Not yet
          </Button>
          <Button className="!bg-live !text-white" onClick={goLive}>
            Go live now
          </Button>
        </div>
      </Dialog>
      <CancelSession
        open={cancel}
        count={b.seatsFilled}
        onClose={() => setCancel(false)}
        onDone={(reason) => {
          edit(s.id, { status: "cancelled", reason });
          router.push(`/tutor/batches/${b.id}`);
        }}
      />
    </>
  );
}

function CopyRow({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const toast = useToast();
  const [show, setShow] = useState(false);
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-2 rounded-2xl border-[1.5px] border-line bg-white p-1.5 pl-4">
        <code className="min-w-0 flex-1 truncate text-sm">{secret && !show ? "•".repeat(24) : value}</code>
        {secret && (
          <button onClick={() => setShow(!show)} aria-label={show ? "Hide key" : "Show key"} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5">
            {show ? <EyeOffIcon width={16} height={16} /> : <EyeIcon width={16} height={16} />}
          </button>
        )}
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              toast({ tone: "success", text: `${label} copied` });
            } catch {
              toast({ tone: "error", text: "Could not copy. Select it and copy by hand." });
            }
          }}
          className="min-h-10 rounded-pill bg-ink px-4 text-sm font-bold text-white"
        ><Liquid />
          Copy
        </button>
      </div>
    </div>
  );
}

export function CancelSession({ open, count, onClose, onDone }: { open: boolean; count: number; onClose: () => void; onDone: (reason: string) => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  return (
    <Dialog open={open} onClose={onClose} title="Cancel this class?">
      <TextArea label="Reason (students will see this)" rows={3} autoFocus value={reason} onChange={(e) => (setReason(e.target.value), setErr(""))} error={err} />
      <p className="mt-3 text-sm text-muted">{count} students are notified straight away.</p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose}>
          Keep class
        </Button>
        <Button
          variant="dark"
          className="!bg-danger"
          onClick={() => {
            if (reason.trim().length < 5) return setErr("Add a short reason");
            toast({ tone: "success", text: `Class cancelled. ${count} students notified.` });
            onDone(reason.trim());
          }}
        >
          Cancel class
        </Button>
      </div>
    </Dialog>
  );
}

