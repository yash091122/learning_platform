"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { fieldErrors, RESUME_MAX, RESUME_TYPES, teachSchema } from "@/lib/validation";
import { FileIcon, UploadIcon } from "../icons";
import { Button, Checkbox, Field, TextArea } from "../kit";

const TAKEN = ["taken@example.com"]; // mock: the API checks for an existing application

export function TeachForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [subjects, setSubjects] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);

  // only where the form is beside the headline: on a phone it would scroll past it
  useEffect(() => {
    if (matchMedia("(min-width: 64rem)").matches) formRef.current?.querySelector<HTMLElement>("[name=name]")?.focus({ preventScroll: true });
  }, []);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    const bad = !RESUME_TYPES.includes(f.type) ? "Use a PDF or Word file" : f.size > RESUME_MAX ? "Keep the file under 5 MB" : "";
    setErrors((e) => ({ ...e, resume: bad }));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      name: fd.get("name"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      role: fd.get("role"),
      years: fd.get("years"),
      subjects,
      topic: fd.get("topic"),
      demo: fd.get("demo"),
      resume: file ?? new File([], ""),
      bio: fd.get("bio"),
      consent,
    };
    const parsed = teachSchema.safeParse(data);
    const errs = parsed.success ? {} : fieldErrors(parsed.error);
    if (parsed.success && TAKEN.includes(parsed.data.email.toLowerCase())) errs.email = "We already have an application from this email. We will be in touch soon.";
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"], [data-field="${Object.keys(errs)[0]}"]`);
      first?.focus();
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900)); // stands in for POST /api/v1/tutor-applications
    router.push("/teach/thanks");
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="frost space-y-5 rounded-[32px] p-5 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="name" autoComplete="name" error={errors.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <Field label="Phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" prefix="+91" maxLength={10} error={errors.phone} />
        <Field label="Current role and company" name="role" placeholder="SDE-2 at a fintech" hint="A description is fine. No need to name your employer." error={errors.role} />
        <Field label="Years of experience" name="years" type="number" inputMode="numeric" min={1} max={40} error={errors.years} />
        <Field label="Demo video link" name="demo" type="url" optional placeholder="https://" error={errors.demo} />
      </div>

      <fieldset data-field="subjects" tabIndex={-1} className="outline-none">
        <legend className="mb-2 text-sm font-semibold">Subjects you can teach</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const on = subjects.includes(c);
            return (
              <motion.button
                type="button"
                key={c}
                whileTap={{ scale: 0.94 }}
                aria-pressed={on}
                onClick={() => setSubjects((s) => (on ? s.filter((x) => x !== c) : [...s, c]))}
                className={`min-h-11 rounded-pill border-[1.5px] px-4 text-sm font-bold transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}
              >
                {on ? "✓ " : ""}
                {c}
              </motion.button>
            );
          })}
        </div>
        {errors.subjects && (
          <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
            {errors.subjects}
          </p>
        )}
      </fieldset>

      <Field label="A topic you could teach in 20 minutes" name="topic" placeholder="Why binary search fails on rotated arrays" error={errors.topic} />

      {/* resume upload */}
      <div>
        <p className="mb-1.5 text-sm font-semibold" id="resume-label">
          Resume
        </p>
        <label
          data-field="resume"
          tabIndex={-1}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            pickFile(e.dataTransfer.files[0]);
          }}
          className={`flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed p-5 text-center transition-colors focus-within:shadow-[0_0_0_4px_var(--color-brand-soft)] ${
            drag ? "border-brand bg-brand-soft" : errors.resume ? "border-danger bg-danger/5" : "border-line bg-app hover:border-ink/30"
          }`}
        >
          <input
            type="file"
            name="resume"
            accept=".pdf,.doc,.docx"
            aria-labelledby="resume-label"
            className="sr-only"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          <AnimatePresence mode="wait" initial={false}>
            {file ? (
              <motion.span key="f" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-2 font-bold">
                <FileIcon width={20} height={20} className="text-brand-deep" /> {file.name}
                <span className="text-xs font-semibold text-muted">({(file.size / 1024 / 1024).toFixed(1)} MB) · change</span>
              </motion.span>
            ) : (
              <motion.span key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-1">
                <motion.span animate={{ y: [0, -4, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
                  <UploadIcon width={24} height={24} />
                </motion.span>
                <span className="font-bold">Drop your resume here, or tap to choose</span>
                <span className="text-xs text-muted">PDF or Word, up to 5 MB</span>
              </motion.span>
            )}
          </AnimatePresence>
        </label>
        {errors.resume && (
          <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
            {errors.resume}
          </p>
        )}
      </div>

      <TextArea label="Short bio" name="bio" rows={5} placeholder="How you got into teaching, what students say about your classes…" error={errors.bio} />
      <Checkbox
        checked={consent}
        onChange={setConsent}
        error={errors.consent}
        label="I agree that the team may contact me about this application and store my details for 12 months."
      />
      <Button type="submit" size="lg" loading={busy} arrow className="w-full sm:w-auto">
        Send application
      </Button>
    </form>
  );
}
