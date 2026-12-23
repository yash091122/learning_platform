/* Zod schemas for public and auth forms. The API re-validates with the same rules;
   the client copy only gives instant, friendly feedback. */
import { z } from "zod";

const email = z.string().trim().min(1, "Enter your email").email("That email looks off. Try name@college.edu");
const phone = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number");
const name = z.string().trim().min(2, "Enter your full name").max(80, "That is a bit long");

export const passwordRule = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[A-Za-z]/, "Add a letter")
  .regex(/\d/, "Add a number");

export const signupSchema = z.object({
  name,
  email,
  phone,
  password: passwordRule,
  terms: z.literal(true, { error: "Please accept the terms to continue" }),
});

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password") });
export const phoneSchema = z.object({ phone });
export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ password: passwordRule, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

export const payerSchema = z.object({
  name,
  email,
  phone,
  terms: z.literal(true, { error: "Please accept the terms and refund policy" }),
});

export const contactSchema = z.object({
  name,
  email,
  topic: z.string().min(1, "Pick a topic"),
  message: z.string().trim().min(20, "Tell us a little more (20 characters or more)").max(2000),
});

export const RESUME_TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
export const RESUME_MAX = 5 * 1024 * 1024;

export const teachSchema = z.object({
  name,
  email,
  phone,
  role: z.string().trim().min(2, "Tell us your current role"),
  years: z.coerce.number({ error: "Enter a number" }).int().min(1, "At least 1 year of experience").max(40, "Check this number"),
  subjects: z.array(z.string()).min(1, "Pick at least one subject"),
  topic: z.string().trim().min(5, "Give us a topic you could teach in 20 minutes"),
  demo: z.union([z.literal(""), z.string().trim().url("Paste a full link, starting with https://")]),
  resume: z
    .instanceof(File, { message: "Attach your resume" })
    .refine((f) => f.size > 0, "Attach your resume")
    .refine((f) => RESUME_TYPES.includes(f.type), "Use a PDF or Word file")
    .refine((f) => f.size <= RESUME_MAX, "Keep the file under 5 MB"),
  bio: z.string().trim().min(80, "A few more lines, please (80 characters or more)").max(1200),
  consent: z.literal(true, { error: "We need your OK to contact you" }),
});

/* First error message per field, for inline display */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export const profileSchema = z.object({ name, email, phone, college: z.string().trim().max(120, "That is a bit long") });
export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Enter your current password"), password: passwordRule, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" })
  .refine((v) => v.password !== v.current, { path: ["password"], message: "Pick a password you have not used here" });
export const ticketSchema = z.object({
  category: z.string().min(1, "Pick a category"),
  subject: z.string().trim().min(5, "Add a short subject (5 characters or more)").max(120),
  message: z.string().trim().min(20, "Tell us a little more (20 characters or more)").max(2000),
});

/* Tutor profile and payout details (T-15) */
const optionalUrl = z.union([z.literal(""), z.string().trim().url("Enter a full link starting with https://")]);
export const tutorProfileSchema = z.object({
  name,
  headline: z.string().trim().min(10, "Add a headline (10 characters or more)").max(80, "Keep it under 80 characters"),
  bio: z.string().trim().min(80, "Write at least 80 characters so students get to know you").max(800, "Keep it under 800 characters"),
  background: z.array(z.string().trim().min(2)).min(1, "Add at least one role or company type"),
  skills: z.array(z.string().trim().min(1)).min(1, "Add at least one skill"),
  languages: z.array(z.string()).min(1, "Pick at least one language"),
  linkedin: optionalUrl,
  website: optionalUrl,
  intro: optionalUrl,
});
export const payoutSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("bank"),
    holder: z.string().trim().min(3, "Enter the name on the account"),
    account: z.string().regex(/^\d{9,18}$/, "Account numbers are 9 to 18 digits"),
    ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "IFSC looks like ABCD0123456"),
  }),
  z.object({ method: z.literal("upi"), upi: z.string().trim().regex(/^[\w.-]{2,}@[a-zA-Z]{2,}$/, "UPI IDs look like name@bank") }),
]);
