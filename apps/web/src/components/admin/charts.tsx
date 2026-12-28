"use client";

/* One-series bar chart and a horizontal bar list. Per-bar tooltip on hover and focus,
   recessive grid, 4px rounded tops on the baseline, 2px gaps, and a table view. */

import { motion } from "motion/react";
import { useId, useState } from "react";

type Point = { label: string; value: number };
const FILL = { violet: "bg-violet-deep", peach: "bg-brand-deep" } as const;

const nice = (max: number) => {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  return ([1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= max) ?? max);
};

export function BarChart({ data, format, tone = "violet", title, height = 180, today }: { data: Point[]; format: (v: number) => string; tone?: keyof typeof FILL; title: string; height?: number; /** Grey, with only the last bar in red. */ today?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const top = nice(Math.max(...data.map((d) => d.value)));
  const ticks = [top, top / 2, 0];
  const show = (i: number) => i === 0 || i === data.length - 1 || i === Math.floor(data.length / 2);
  const id = useId();
  return (
    <figure className="min-w-0">
      <figcaption className="sr-only">{title}</figcaption>
      <div className="relative flex gap-2">
        <div className="flex shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-muted" style={{ height }} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {format(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" style={{ height }} aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="block h-px w-full bg-line" />
            ))}
          </div>
          <div className="relative flex items-end gap-[2px]" style={{ height }} role="list" aria-label={title}>
            {data.map((d, i) => (
              <div
                key={d.label + i}
                role="listitem"
                tabIndex={0}
                aria-label={`${d.label}: ${format(d.value)}`}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="relative flex h-full min-w-0 flex-1 items-end rounded-t-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ink"
              >
                <motion.span
                  initial={{ height: 0 }}
                  animate={{ height: `${(d.value / top) * 100}%` }}
                  transition={{ delay: i * (0.4 / data.length), type: "spring", stiffness: 140, damping: 20 }}
                  className={`block w-full rounded-t-[4px] ${today ? (i === data.length - 1 ? "bg-brand" : "bg-ink/20") : FILL[tone]} transition-opacity ${hover !== null && hover !== i ? "opacity-50" : ""}`}
                />
                {hover === i && (
                  <span
                    role="tooltip"
                    id={`${id}-${i}`}
                    className={`pointer-events-none absolute bottom-full z-20 mb-2 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-white shadow-lift ${i > data.length * 0.6 ? "right-0" : i < data.length * 0.4 ? "left-0" : "left-1/2 -translate-x-1/2"}`}
                  >
                    <b className="block text-sm">{format(d.value)}</b>
                    <span className="text-[11px] text-white/70">{d.label}</span>
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="relative mt-1.5 h-4 text-[11px] text-muted" aria-hidden>
            {data.map((d, i) =>
              show(i) ? (
                <span
                  key={d.label + i}
                  className="absolute top-0 whitespace-nowrap"
                  style={i === 0 ? { left: 0 } : i === data.length - 1 ? { right: 0 } : { left: `${((i + 0.5) / data.length) * 100}%`, transform: "translateX(-50%)" }}
                >
                  {d.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
      <TableView data={data} format={format} title={title} />
    </figure>
  );
}

export function TableView({ data, format, title }: { data: Point[]; format: (v: number) => string; title: string }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-xs font-bold text-muted hover:text-ink">View as table</summary>
      <div className="max-h-56 overflow-auto rounded-2xl bg-white">
        <table className="w-full text-left">
          <caption className="sr-only">{title}</caption>
          <tbody className="divide-y divide-line">
            {data.map((d, i) => (
              <tr key={d.label + i}>
                <th scope="row" className="px-3 py-1.5 font-medium text-muted">
                  {d.label}
                </th>
                <td className="px-3 py-1.5 text-right font-bold tabular-nums">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/* Horizontal bars with direct labels: ranking or a funnel */
export function HBars({ data, format, tone = "violet", note }: { data: Point[]; format: (v: number) => string; tone?: keyof typeof FILL; note?: (d: Point, i: number) => string | undefined }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.label} className="text-sm">
          <span className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate font-semibold">{d.label}</span>
            <span className="shrink-0 tabular-nums">
              <b>{format(d.value)}</b>
              {note?.(d, i) && <span className="ml-1.5 text-xs text-muted">{note(d, i)}</span>}
            </span>
          </span>
          <span className="mt-1.5 block h-2.5 rounded-pill bg-ink/5">
            <motion.span initial={{ width: 0 }} animate={{ width: `${(d.value / max) * 100}%` }} transition={{ delay: i * 0.06, type: "spring", stiffness: 120, damping: 20 }} className={`block h-full rounded-pill ${FILL[tone]}`} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/* Range presets → bars: daily up to a month, weekly beyond */
export const RANGES = ["7 days", "30 days", "90 days"] as const;
export type Range = (typeof RANGES)[number];
export const rangeDays = (r: Range) => Number(r.split(" ")[0]);
export function bucket(values: number[], now: number, days: number): Point[] {
  const day = (k: number) => new Date(now - (days - 1 - k) * 86_400_000);
  const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  if (days <= 31) return values.slice(-days).map((v, k) => ({ label: fmt(day(k)), value: v }));
  const out: Point[] = [];
  const slice = values.slice(-days);
  for (let k = 0; k < slice.length; k += 7) out.push({ label: `Wk of ${fmt(day(k))}`, value: slice.slice(k, k + 7).reduce((a, b) => a + b, 0) });
  return out;
}
