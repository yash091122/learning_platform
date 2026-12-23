import type { ReactNode } from "react";

export type LegalSection = { id: string; title: string; body: ReactNode };

/* Versioned legal page with a sticky table of contents on desktop. Server component. */
export function LegalPage({ title, version, updated, intro, sections, footer }: { title: string; version: string; updated: string; intro: string; sections: LegalSection[]; footer?: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-10">
      <p className="font-hand text-2xl text-brand-deep">the fine print, in plain words</p>
      <h1 className="mt-2 text-[clamp(2.2rem,1.5rem+3vw,3.6rem)] font-extrabold leading-none tracking-[-0.04em]">{title}</h1>
      <p className="mt-4 inline-flex flex-wrap gap-2 text-sm font-semibold">
        <span className="rounded-pill bg-ink px-3 py-1 text-white">Version {version}</span>
        <span className="rounded-pill bg-white/80 px-3 py-1">
          Last updated <time dateTime={updated}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${updated}T00:00:00Z`))}</time>
        </span>
      </p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-28 space-y-1 text-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex min-h-9 items-center gap-2 rounded-pill px-3 font-semibold text-ink/70 hover:bg-white hover:text-ink">
                  <span className="text-xs text-muted">{String(i + 1).padStart(2, "0")}</span> {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl rounded-[32px] border-[1.5px] border-white bg-white/80 p-6 sm:p-10">
          <p className="text-lg leading-relaxed text-ink/80">{intro}</p>
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="mt-10 scroll-mt-28">
              <h2 className="text-xl font-extrabold">
                <span className="mr-2 text-brand-deep">{i + 1}.</span>
                {s.title}
              </h2>
              <div className="mt-3 space-y-3 leading-relaxed text-ink/80 [&_li]:ml-5 [&_li]:list-disc">{s.body}</div>
            </section>
          ))}
          {footer}
        </div>
      </div>
    </div>
  );
}
