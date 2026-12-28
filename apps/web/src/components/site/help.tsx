"use client";

import { useState } from "react";
import { HELP_FAQ } from "@/lib/catalog";
import { AwardIcon, ChatIcon, FileIcon, PlayIcon, SearchIcon, ShieldIcon, VideoIcon } from "../icons";
import { ButtonLink, EmptyState } from "../kit";
import { ParallaxStage } from "../motion";
import { Heads, Rows, Stage, StageRed, StageSteps, StageTitle, StageView, type StageTab } from "../stage";

const ALL = "All";
/* the ids are the topics of HELP_FAQ */
const TABS: StageTab[] = [
  { id: ALL, label: "All", title: "All topics", Icon: ChatIcon, art: null, tilt: 0 },
  { id: "Payments", label: "Payments", title: "Payments", Icon: FileIcon, art: "coin", tilt: 9 },
  { id: "Classes", label: "Classes", title: "Classes", Icon: VideoIcon, art: "cap", tilt: -7 },
  { id: "Recordings", label: "Recordings", title: "Recordings", Icon: PlayIcon, art: "camera", tilt: 10 },
  { id: "Certificates", label: "Certificates", title: "Certificates", Icon: AwardIcon, art: "trophy", tilt: -8 },
  { id: "Refunds", label: "Refunds", title: "Refunds", Icon: ShieldIcon, art: "shield", tilt: 9 },
];

type Vote = "yes" | "no";

function Answer({ text, vote, onVote }: { text: string; vote?: Vote; onVote: (v: Vote) => void }) {
  return (
    <>
      <p>{text}</p>
      <div className="mt-4 flex min-h-11 flex-wrap items-center gap-2 text-sm">
        {vote ? (
          <span role="status" className="font-semibold text-ink/75">
            {vote === "yes" ? "Glad it helped ✦" : "Sorry about that. Contact us below and we will sort it out."}
          </span>
        ) : (
          <>
            <span className="font-semibold text-ink/75">Was this helpful?</span>
            {(["yes", "no"] as const).map((v) => (
              <button key={v} onClick={() => onVote(v)} className="min-h-11 rounded-pill bg-white/80 px-4 font-semibold transition-colors hover:bg-white">
                {v === "yes" ? "👍 Yes" : "👎 No"}
              </button>
            ))}
          </>
        )}
      </div>
    </>
  );
}

export function HelpCenter() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState(ALL);
  const [open, setOpen] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<string, Vote>>({});
  const s = q.trim().toLowerCase();
  const groups = HELP_FAQ.filter((g) => topic === ALL || g.topic === topic)
    .map((g) => ({ ...g, items: g.items.filter((i) => !s || `${i.q} ${i.a}`.toLowerCase().includes(s)) }))
    .filter((g) => g.items.length);
  const index = TABS.findIndex((t) => t.id === topic);
  const view = TABS[index];

  return (
    <Stage category="HR & Behavioral" className="-mt-24 sm:-mt-28">
      <ParallaxStage className="relative">
        <div className="grid overflow-clip lg:grid-cols-[43%_1fr] xl:grid-cols-[max(43%,calc(var(--left)+29rem))_1fr]">
          <div className="relative flex flex-col lg:sticky lg:top-0 lg:h-[clamp(700px,100dvh,920px)]">
            <StageRed index={index} view={view} cover="hr-and-behavioral-lab" wide="lg">
              <p className="font-hand text-2xl leading-none">how can we help?</p>
              <StageTitle text="Help centre" />
              <p className="mt-4 max-w-[13rem] text-[17px] font-medium leading-snug">Short answers to the things students ask most.</p>
            </StageRed>
            <StageSteps label="Help topics" tabs={TABS} value={topic} onSelect={setTopic} className="grid grid-cols-3 sm:flex sm:gap-3 lg:gap-0 lg:pb-8 xl:gap-1.5" />
          </div>

          <div className="stage-view min-w-0 pb-10 pt-4 lg:pt-[clamp(7.5rem,15dvh,9.5rem)]">
            <div className="stage-pad mb-8">
              <label className="relative flex h-16 items-center rounded-pill bg-white shadow-soft transition-shadow focus-within:ring-2 focus-within:ring-brand">
                <span className="sr-only">Search help articles</span>
                <SearchIcon width={20} height={20} className="pointer-events-none absolute left-6 text-muted" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search: refund, recording…"
                  className="h-full w-full min-w-0 rounded-pill bg-transparent pl-14 pr-6 font-medium outline-none"
                />
              </label>
            </div>

            <StageView view={view}>
              {groups.map((g) => (
                <section key={g.topic} aria-label={g.topic} className="mb-8">
                  {topic === ALL && <Heads left={g.topic} right={`${g.items.length} ${g.items.length === 1 ? "answer" : "answers"}`} />}
                  <Rows
                    open={g.items.findIndex((i) => i.q === open)}
                    onOpen={(i) => setOpen(g.items[i]?.q ?? null)}
                    items={g.items.map((i) => ({ title: i.q, body: <Answer text={i.a} vote={votes[i.q]} onVote={(v) => setVotes((x) => ({ ...x, [i.q]: v }))} /> }))}
                  />
                </section>
              ))}
              {!groups.length && (
                <div className="stage-pad">
                  <EmptyState title="No answers for that yet" body="Ask us directly. We usually reply within a few hours." action={<ButtonLink href="/contact">Contact support</ButtonLink>} />
                </div>
              )}
            </StageView>

            <div className="stage-pad mt-10">
              <div className="flex flex-col items-center gap-4 rounded-[32px] bg-ink p-8 text-center text-white">
                <p className="font-hand text-2xl text-brand">still stuck?</p>
                <p className="text-xl font-bold">Talk to a real person</p>
                <ButtonLink href="/contact" arrow>
                  Contact support
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </ParallaxStage>
    </Stage>
  );
}
