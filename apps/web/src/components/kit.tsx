"use client";

/* Shared building blocks for public, auth and (later) checkout screens. */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  CheckIcon,
  ChevronDown,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  StarIcon,
  WifiOffIcon,
} from "./icons";
import { Art } from "./art";
import { Liquid } from "./liquid-glass";
import { Glass } from "./glass";

/* ───────── Button ───────── */
type Variant = "primary" | "dark" | "ghost" | "light";
const TONE = { primary: "red", dark: "ink", ghost: "clear", light: "clear" } as const;

type BtnBase = {
  variant?: Variant;
  size?: "md" | "lg";
  loading?: boolean;
  arrow?: boolean;
  className?: string;
  children: ReactNode;
};

/* Liquid glass. A colour asked for with `!bg-danger` or `!bg-live` becomes the colour of the glass. */
function btnLook(variant: Variant, size: "md" | "lg", className = "") {
  const fill = /!bg-(danger|live)/.exec(className)?.[1];
  const tone = fill ? "red" : TONE[variant];
  const small = /(^|\s)!?(text-sm|min-h-1[01])/.test(className);
  return {
    tone,
    style: fill ? ({ "--fill": `var(--color-${fill})` } as CSSProperties) : undefined,
    className: `gbtn gbtn-${tone} ${small ? "gbtn-sm" : ""} group/btn relative inline-flex select-none items-center justify-center gap-2 rounded-pill leading-tight disabled:cursor-not-allowed disabled:opacity-60 ${
      size === "lg" ? "min-h-14 px-7" : "min-h-12 px-6"
    } ${className.replace(/!bg-\S+|!?text-sm/g, "")}`,
  };
}

function BtnInner({
  loading,
  arrow,
  children,
}: {
  loading?: boolean;
  arrow?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <AnimatePresence initial={false}>
        {loading && (
          <motion.span
            key="spin"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 18, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="inline-block h-[18px] overflow-hidden"
            aria-hidden
          >
            <span className="block h-[18px] w-[18px] animate-spin rounded-full border-2 border-current border-r-transparent" />
          </motion.span>
        )}
      </AnimatePresence>
      {children}
      {arrow && (
        <ArrowRight
          width={18}
          height={18}
          className="transition-transform duration-300 group-hover/btn:translate-x-1"
        />
      )}
    </>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading,
  arrow,
  className,
  children,
  disabled,
  style,
  ...rest
}: BtnBase & Omit<ComponentProps<typeof motion.button>, "children">) {
  const look = btnLook(variant, size, className);
  return (
    <motion.button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={look.className}
      style={{ ...look.style, ...style }}
      {...rest}
    >
      <Liquid clear={look.tone === "clear"} />
      <BtnInner loading={loading} arrow={arrow}>
        {children}
      </BtnInner>
    </motion.button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  arrow,
  className,
  children,
}: BtnBase & { href: string }) {
  const look = btnLook(variant, size, className);
  return (
    <span className="inline-flex">
      <Link href={href} className={look.className} style={look.style}>
        <Liquid clear={look.tone === "clear"} />
        <BtnInner arrow={arrow}>{children}</BtnInner>
      </Link>
    </span>
  );
}

/* ───────── Form fields ───────── */
type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  prefix?: ReactNode;
  optional?: boolean;
} & Omit<ComponentProps<"input">, "prefix">;

export function Field({
  label,
  error,
  hint,
  prefix,
  optional,
  className = "",
  id,
  ...rest
}: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label
        htmlFor={fid}
        className="mb-1.5 flex items-baseline justify-between text-sm font-semibold"
      >
        {label}
        {optional && (
          <span className="text-xs font-medium text-muted">Optional</span>
        )}
      </label>
      <div
        className={`flex min-h-12 items-center rounded-2xl border-[1.5px] bg-white transition-[border-color,box-shadow] duration-200 focus-within:shadow-[0_0_0_4px_var(--color-brand-soft)] ${
          error
            ? "border-danger focus-within:border-danger"
            : "border-line focus-within:border-brand"
        }`}
      >
        {prefix && (
          <span className="pl-4 text-sm font-semibold text-muted">
            {prefix}
          </span>
        )}
        <input
          id={fid}
          aria-invalid={!!error || undefined}
          aria-describedby={
            error ? `${fid}-err` : hint ? `${fid}-hint` : undefined
          }
          className="h-12 w-full min-w-0 rounded-2xl bg-transparent px-4 text-[15px] font-medium outline-none placeholder:text-muted/70"
          {...rest}
        />
      </div>
      <FieldMessage id={fid} error={error} hint={hint} />
    </div>
  );
}

export function FieldMessage({
  id,
  error,
  hint,
}: {
  id: string;
  error?: string;
  hint?: string;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {error ? (
        <motion.p
          key="e"
          id={`${id}-err`}
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0, x: [0, -4, 4, -2, 0] }}
          exit={{ opacity: 0 }}
          className="mt-1.5 text-[13px] font-medium text-danger"
        >
          {error}
        </motion.p>
      ) : hint ? (
        <motion.p
          key="h"
          id={`${id}-hint`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="mt-1.5 text-[13px] text-muted"
        >
          {hint}
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}

export function TextArea({
  label,
  error,
  hint,
  className = "",
  id,
  ...rest
}: {
  label: string;
  error?: string;
  hint?: string;
} & ComponentProps<"textarea">) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={fid}
        aria-invalid={!!error || undefined}
        className={`min-h-28 w-full rounded-2xl border-[1.5px] bg-white px-4 py-3 text-[15px] font-medium outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 focus:shadow-[0_0_0_4px_var(--color-brand-soft)] ${
          error ? "border-danger" : "border-line focus:border-brand"
        }`}
        {...rest}
      />
      <FieldMessage id={fid} error={error} hint={hint} />
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  options,
  className = "",
  id,
  ...rest
}: {
  label: string;
  error?: string;
  hint?: string;
  options: readonly string[];
} & ComponentProps<"select">) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={fid}
          aria-invalid={!!error || undefined}
          className={`h-12 w-full appearance-none rounded-2xl border-[1.5px] bg-white pl-4 pr-10 text-[15px] font-medium outline-none transition-[border-color,box-shadow] focus:shadow-[0_0_0_4px_var(--color-brand-soft)] ${
            error ? "border-danger" : "border-line focus:border-brand"
          }`}
          {...rest}
        >
          {options.map((o) => (
            <option key={o} value={o === options[0] && rest.required ? "" : o}>
              {o}
            </option>
          ))}
        </select>
        <ChevronDown
          width={18}
          height={18}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
        />
      </div>
      <FieldMessage id={fid} error={error} hint={hint} />
    </div>
  );
}

export function Checkbox({
  label,
  error,
  checked,
  onChange,
  id,
}: {
  label: ReactNode;
  error?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div>
      <label
        htmlFor={fid}
        className="flex cursor-pointer items-start gap-3 text-sm"
      >
        <span className="relative mt-0.5 grid h-6 w-6 shrink-0 place-items-center">
          <input
            id={fid}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="peer absolute inset-0 cursor-pointer opacity-0"
          />
          <span
            className={`h-6 w-6 rounded-lg border-[1.5px] transition-colors duration-200 peer-focus-visible:shadow-[0_0_0_4px_var(--color-brand-soft)] ${
              checked
                ? "border-ink bg-ink"
                : error
                  ? "border-danger bg-white"
                  : "border-line bg-white"
            }`}
          />
          <AnimatePresence>
            {checked && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="pointer-events-none absolute text-brand"
              >
                <CheckIcon width={16} height={16} strokeWidth={3} />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <span className="leading-relaxed text-ink/85">{label}</span>
      </label>
      <FieldMessage id={fid} error={error} />
    </div>
  );
}

/* Password with show/hide and a strength meter */
export function passwordScore(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}
const STRENGTH = [
  { label: "Too short", color: "bg-danger" },
  { label: "Weak", color: "bg-danger" },
  { label: "Okay", color: "bg-warning" },
  { label: "Good", color: "bg-success" },
  { label: "Strong", color: "bg-success" },
];

export function StrengthMeter({ value }: { value: string }) {
  const score = passwordScore(value);
  return (
    <div className="mt-2 flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <motion.span
            key={i}
            className={`h-1.5 flex-1 rounded-pill ${i < score ? STRENGTH[score].color : "bg-line"}`}
            animate={{ scaleY: i < score ? [1, 1.8, 1] : 1 }}
            transition={{ duration: 0.3 }}
          />
        ))}
      </div>
      <span className="w-16 text-right text-xs font-semibold text-muted">
        {STRENGTH[score].label}
      </span>
    </div>
  );
}

export function PasswordField({
  meter,
  ...props
}: FieldProps & { meter?: boolean }) {
  const [show, setShow] = useState(false);
  const value = String(props.value ?? "");
  return (
    <div className={props.className}>
      <div className="relative">
        <Field {...props} className="" type={show ? "text" : "password"} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-2 top-[30px] grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:text-ink"
        >
          {show ? (
            <EyeOffIcon width={18} height={18} />
          ) : (
            <EyeIcon width={18} height={18} />
          )}
        </button>
      </div>
      {meter && value && <StrengthMeter value={value} />}
    </div>
  );
}

/* ───────── Dialog: centred on desktop, bottom sheet on mobile ───────── */
const subscribeNoop = () => () => {};
export function useIsClient() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const isClient = useIsClient();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Parents pass a new onClose on every render (and some re-render every second), so keep it in a ref:
  // the effect below must run only when the dialog opens, or it would steal focus and close open dropdowns.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>(
          "a,button,input,select,textarea,[tabindex]:not([tabindex='-1'])",
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(
      () =>
        (
          panel.current?.querySelector<HTMLElement>("[data-autofocus]") ??
          panel.current?.querySelector<HTMLElement>(
            "input,button:not([data-close])",
          )
        )?.focus(),
      80,
    );
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      clearTimeout(t);
      prev?.focus();
    };
  }, [open]);

  if (!isClient) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-ink/30 backdrop-blur-[6px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
            className={`pb-safe relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[36px] bg-[linear-gradient(180deg,white,var(--color-app))] p-5 shadow-lift sm:rounded-[36px] sm:p-7 ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
          >
            <span
              aria-hidden
              className="mx-auto -mt-1 mb-3 block h-1.5 w-12 rounded-pill bg-ink/15 sm:hidden"
            />
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2
                id={titleId}
                className="text-xl font-extrabold tracking-tight"
              >
                {title}
              </h2>
              <button
                data-close
                onClick={onClose}
                aria-label="Close"
                className="-mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink/5"
              >
                <CloseIcon width={20} height={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ───────── Accordion ───────── */
export function Accordion({
  items,
  defaultOpen = -1,
}: {
  items: { q: string; a: ReactNode }[];
  defaultOpen?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const base = useId();
  return (
    <div className="wob relative">
      <Glass most={28} />
      <ul className="divide-y divide-line/80 overflow-hidden rounded-[28px]">
        {items.map((it, i) => {
          const on = open === i;
          return (
            <li key={it.q}>
              <button
                id={`${base}-b${i}`}
                aria-expanded={on}
                aria-controls={`${base}-p${i}`}
                onClick={() => setOpen(on ? -1 : i)}
                className="flex min-h-16 w-full items-center gap-4 px-5 py-4 text-left font-bold transition-colors hover:bg-brand-soft/40 sm:px-6"
              >
                <span className="flex-1">{it.q}</span>
                <motion.span
                  animate={{
                    rotate: on ? 45 : 0,
                    backgroundColor: on
                      ? "var(--color-ink)"
                      : "var(--color-brand-soft)",
                    color: on ? "#fff" : "var(--color-ink)",
                  }}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-lg leading-none"
                  aria-hidden
                >
                  +
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div
                    id={`${base}-p${i}`}
                    role="region"
                    aria-labelledby={`${base}-b${i}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 30 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 text-[15px] leading-relaxed text-ink/75 sm:px-6">
                      {it.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ───────── Small pieces ───────── */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className="relative inline-block"
          style={{ width: size, height: size }}
          aria-hidden
        >
          <StarIcon width={size} height={size} className="absolute text-line" />
          <span
            className="absolute inset-0 overflow-hidden"
            style={{
              width: `${Math.max(0, Math.min(1, value - i + 1)) * 100}%`,
            }}
          >
            <StarIcon width={size} height={size} className="text-warning" />
          </span>
        </span>
      ))}
    </span>
  );
}

export function DayPills({ days, dark }: { days: number[]; dark?: boolean }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const L = ["S", "M", "T", "W", "T", "F", "S"];
  return (
    <span
      className="inline-flex gap-1"
      aria-label={`Classes on ${days.map((d) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d]).join(", ")}`}
    >
      {order.map((d) => {
        const on = days.includes(d);
        return (
          <span
            key={d}
            aria-hidden
            className={`grid h-6 w-6 place-items-center rounded-full text-[10px] font-extrabold ${
              on
                ? dark
                  ? "bg-brand text-ink"
                  : "bg-ink text-white"
                : dark
                  ? "bg-white/10 text-white/40"
                  : "bg-ink/5 text-muted"
            }`}
          >
            {L[d]}
          </span>
        );
      })}
    </span>
  );
}

export function SeatsBar({
  left,
  total,
  dark,
}: {
  left: number;
  total: number;
  dark?: boolean;
}) {
  const taken = Math.round(((total - left) / total) * 100);
  const urgent = left > 0 && left <= 10;
  return (
    <div>
      <div
        className={`flex items-center justify-between text-xs font-semibold ${dark ? "text-white/70" : "text-muted"}`}
      >
        <span className={urgent ? "font-bold text-danger" : ""}>
          {left === 0
            ? "Batch full"
            : urgent
              ? `Only ${left} seats left`
              : `${left} of ${total} seats left`}
        </span>
        <span className="tabular-nums">{taken}% filled</span>
      </div>
      <div
        className={`mt-1.5 h-1.5 overflow-hidden rounded-pill ${dark ? "bg-white/10" : "bg-ink/5"}`}
      >
        <motion.div
          className={`h-full rounded-pill ${urgent || left === 0 ? "bg-danger" : "bg-brand"}`}
          initial={{ width: 0 }}
          whileInView={{ width: `${taken}%` }}
          viewport={{ once: true }}
          transition={{
            type: "spring",
            stiffness: 50,
            damping: 14,
            delay: 0.2,
          }}
        />
      </div>
    </div>
  );
}

/* Handwritten margin note with a scribbled arrow */
export function HandNote({
  children,
  arrow = "down-left",
  className = "",
}: {
  children: ReactNode;
  arrow?: "down-left" | "down-right" | "left" | "none";
  className?: string;
}) {
  const paths = {
    "down-left": "M70 4 C 60 20, 40 26, 14 40 M14 40 l 10 -2 M14 40 l 3 -9",
    "down-right": "M6 4 C 16 20, 36 26, 62 40 M62 40 l -10 -2 M62 40 l -3 -9",
    left: "M74 22 C 54 10, 30 30, 6 20 M6 20 l 9 -5 M6 20 l 8 6",
  } as const;
  return (
    <span
      className={`inline-flex flex-col font-hand text-xl leading-none text-brand-deep ${className}`}
    >
      <span>{children}</span>
      {arrow !== "none" && (
        <svg viewBox="0 0 80 44" className="mt-1 h-9 w-16" aria-hidden>
          <motion.path
            d={paths[arrow]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: "easeInOut", delay: 0.4 }}
          />
        </svg>
      )}
    </span>
  );
}

/* Strip of washi tape for "stuck-on" cards */
export function Tape({
  className = "",
  tone = "butter",
}: {
  className?: string;
  tone?: "butter" | "blush" | "sky" | "mint";
}) {
  const bg = {
    butter: "bg-butter/70",
    blush: "bg-blush/70",
    sky: "bg-sky/70",
    mint: "bg-mint/70",
  }[tone];
  return (
    <span
      aria-hidden
      className={`absolute z-10 h-6 w-20 ${bg} backdrop-blur-[1px] [clip-path:polygon(4%_0,96%_6%,100%_100%,0_94%)] ${className}`}
    />
  );
}

export function Eyebrow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`font-hand text-2xl leading-none text-brand-deep ${className}`}
    >
      {children}
    </p>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center rounded-[28px] border-[1.5px] border-dashed border-ink/15 bg-white/60 px-6 py-12 text-center"
    >
      <motion.div animate={{ y: [0, -6, 0], rotate: [0, 5, -5, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
        <Art name="magnifier" className="h-24 w-24" />
      </motion.div>
      <p className="mt-4 text-lg font-extrabold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

/* ───────── Menu: "⋯" action menus. Rendered in a portal with fixed position, so tables and
   cards with overflow never clip it; flips up near the bottom; closes on outside click, Escape, scroll. */
export type MenuItem = {
  label: string;
  onSelect?: () => void;
  href?: string;
  danger?: boolean;
};
const ITEM_H = 44;

export function Menu({
  label,
  items,
  trigger,
  className = "",
}: {
  label: string;
  items: MenuItem[];
  trigger: ReactNode;
  className?: string;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);
  const open = pos !== null;

  const toggle = () => {
    if (open) return setPos(null);
    const r = btn.current!.getBoundingClientRect();
    const h = items.length * ITEM_H + 12;
    const right = Math.max(8, innerWidth - r.right);
    setPos(
      r.bottom + 6 + h > innerHeight && r.top > h
        ? { bottom: innerHeight - r.top + 6, right }
        : { top: r.bottom + 6, right },
    );
  };
  const close = (focusBack = true) => {
    setPos(null);
    if (focusBack) btn.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const away = (e: PointerEvent) => {
      if (
        !list.current?.contains(e.target as Node) &&
        !btn.current?.contains(e.target as Node)
      )
        setPos(null);
    };
    const shut = () => setPos(null);
    document.addEventListener("pointerdown", away);
    addEventListener("scroll", shut, true);
    addEventListener("resize", shut);
    return () => {
      document.removeEventListener("pointerdown", away);
      removeEventListener("scroll", shut, true);
      removeEventListener("resize", shut);
    };
  }, [open]);

  const onKey = (e: React.KeyboardEvent) => {
    const all = [
      ...(list.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []),
    ];
    const i = all.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Tab") return close(false);
    const next = {
      Escape: null,
      ArrowDown: all[(i + 1) % all.length],
      ArrowUp: all[(i - 1 + all.length) % all.length],
      Home: all[0],
      End: all.at(-1),
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    if (next === null) close();
    else next?.focus();
  };

  const itemClass = (danger?: boolean) =>
    `flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-semibold outline-none hover:bg-app focus-visible:bg-app ${danger ? "text-danger" : "text-ink"}`;
  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={className}
      >
        {trigger}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {pos && (
              <motion.div
                ref={list}
                id={menuId}
                role="menu"
                aria-label={label}
                onKeyDown={onKey}
                initial={{
                  opacity: 0,
                  scale: 0.95,
                  y: pos.top !== undefined ? -6 : 6,
                }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.14 }}
                style={{ top: pos.top, bottom: pos.bottom, right: pos.right }}
                className={`fixed z-[70] w-52 rounded-2xl border border-line bg-white p-1.5 shadow-lift ${pos.top !== undefined ? "origin-top-right" : "origin-bottom-right"}`}
              >
                {items.map((it) =>
                  it.href ? (
                    <Link
                      key={it.label}
                      href={it.href}
                      role="menuitem"
                      onClick={() => close(false)}
                      className={itemClass(it.danger)}
                    >
                      {it.label}
                    </Link>
                  ) : (
                    <button
                      key={it.label}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close(false);
                        it.onSelect?.();
                      }}
                      className={itemClass(it.danger)}
                    >
                      {it.label}
                    </button>
                  ),
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

/* ───────── Toasts ───────── */
type Toast = {
  id: number;
  tone: "success" | "error" | "info";
  text: string;
  action?: { label: string; run: () => void };
};
const ToastCtx = createContext<(t: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = ++seq.current;
    setToasts((all) => [...all.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), 4000);
  }, []);
  const dot = { success: "bg-success", error: "bg-danger", info: "bg-violet" };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[95] flex flex-col items-center gap-2 px-4 lg:bottom-8"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ y: 30, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 10, opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="pointer-events-auto flex max-w-md items-center gap-3 rounded-pill bg-ink py-2.5 pl-4 pr-2.5 text-sm font-semibold text-white shadow-lift"
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${dot[t.tone]}`}
              />
              <span className="py-1">{t.text}</span>
              {t.action ? (
                <button
                  onClick={() => {
                    t.action?.run();
                    setToasts((all) => all.filter((x) => x.id !== t.id));
                  }}
                  className="min-h-9 rounded-pill bg-white/10 px-3 font-bold text-brand hover:bg-white/20"
                >
                  {t.action.label}
                </button>
              ) : (
                <span className="w-1" />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ───────── Offline banner ───────── */
function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          role="status"
          initial={{ y: -60 }}
          animate={{ y: 0 }}
          exit={{ y: -60 }}
          className="fixed inset-x-0 top-0 z-[100] flex justify-center p-3"
        >
          <span className="flex items-center gap-2 rounded-pill bg-ink px-4 py-2 text-sm font-semibold text-white shadow-lift">
            <WifiOffIcon width={16} height={16} className="text-brand" /> You
            are offline. We will reconnect automatically.
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
