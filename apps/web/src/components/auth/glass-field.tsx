"use client";

/* The glass pill of the sign-up and log-in screens (after 21st.dev/@jahed/components/sign-up; styles: `.glass-field` in app/glass.css).
   Its label rises above it once there is something in it; a password's lock turns into the show/hide button. */
import { AnimatePresence, motion } from "motion/react";
import { useId, useState, type ComponentProps, type ComponentType, type SVGProps } from "react";
import { ArrowRight, EyeIcon, EyeOffIcon } from "../icons";
import { FieldMessage } from "../kit";
import { Liquid } from "../liquid-glass";

type Props = {
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  value: string;
  error?: string;
  hint?: string;
  prefix?: string;
  /** Goes on to the next step: a round button that grows out of the end once something is typed. */
  next?: { label: string; busy?: boolean };
} & Omit<ComponentProps<"input">, "prefix" | "value">;

export function GlassField({ label, Icon, value, error, hint, prefix, next, type, ...rest }: Props) {
  const id = useId();
  const [show, setShow] = useState(false);
  const secret = type === "password";
  return (
    <div>
      <label htmlFor={id} className={`block h-6 pl-5 text-[13px] font-semibold text-ink/75 transition duration-300 ${value ? "" : "translate-y-2 opacity-0"}`}>
        {label}
      </label>
      <div className="glass-field" data-error={error ? "" : undefined}>
        {secret && value ? (
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-ink/75 transition-colors hover:text-ink">
            {show ? <EyeOffIcon width={20} height={20} /> : <EyeIcon width={20} height={20} />}
          </button>
        ) : (
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center text-ink/75">
            <Icon width={20} height={20} />
          </span>
        )}
        {prefix && <span className="mr-2 font-semibold text-ink/75">{prefix}</span>}
        <input
          id={id}
          type={secret && show ? "text" : type}
          value={value}
          placeholder={label}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className="h-12 min-w-0 flex-1 rounded-pill bg-transparent pr-3 text-base font-medium shadow-none! outline-none! placeholder:text-ink/65"
          {...rest}
        />
        <AnimatePresence>
          {next && value && (
            <motion.span className="flex shrink-0 justify-end" initial={{ width: 0, scale: 0 }} animate={{ width: 48, scale: 1 }} exit={{ width: 0, scale: 0 }} transition={{ type: "spring", stiffness: 320, damping: 24 }}>
              <button type="submit" aria-label={next.label} aria-busy={next.busy || undefined} disabled={next.busy} className="gbtn gbtn-red gbtn-sm grid h-12 w-12 shrink-0 place-items-center rounded-full">
                <Liquid />
                {next.busy ? <span className="block h-[18px] w-[18px] animate-spin rounded-full border-2 border-current border-r-transparent" /> : <ArrowRight width={20} height={20} />}
              </button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="pl-5">
        <FieldMessage id={id} error={error} hint={hint} />
      </div>
    </div>
  );
}
