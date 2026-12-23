/* Admin mock data (Part F). Replaced by /api/v1/admin/* calls.
   Times are offsets from "now" (days, hours or minutes) so the screens stay fresh; money is in paise.
   Nothing here is trusted for access: the API checks the staff role on every request. */

import { BOY, GIRL } from "./avatars";
import { COURSES, HOME_FAQ, TESTIMONIALS, TUTORS, getCourse, getTutor, type Batch, type Course } from "./catalog";
import { BRAND } from "./site";
import { tutorCourses, type TCourse } from "./tutor";

/* ───────── staff roles and permissions ───────── */
export type StaffRole = "owner" | "manager" | "support";
export const PERMS = ["dashboard", "live", "users", "applications", "tutors", "courses", "batches", "payments", "refunds", "coupons", "payouts", "reviews", "content", "broadcasts", "analytics", "support", "settings", "audit", "team"] as const;
export type Perm = (typeof PERMS)[number];
export const ROLE_LABEL: Record<StaffRole, string> = { owner: "Owner", manager: "Manager", support: "Support agent" };
export const ROLE_PERMS: Record<StaffRole, readonly Perm[]> = {
  owner: PERMS,
  manager: PERMS.filter((p) => p !== "settings" && p !== "team"),
  support: ["dashboard", "live", "users", "payments", "refunds", "reviews", "support"],
};
export const STAFF_ACCOUNTS: Record<string, { name: string; role: StaffRole; seed: number }> = {
  "admin@demo.in": { name: "Aditi Rao", role: "owner", seed: GIRL(3) },
  "support@demo.in": { name: "Farhan Ali", role: "support", seed: BOY(4) },
};

/* ───────── users ───────── */
export type UserStatus = "active" | "suspended" | "unverified";
export type AUser = { id: string; name: string; email: string; phone: string; role: "student" | "tutor" | "admin"; status: UserStatus; college: string; joinedDays: number; activeDays: number; seed: number };

const PEOPLE: [string, "m" | "f"][] = [
  ["Aarav Verma", "m"], ["Diya Menon", "f"], ["Kabir Shah", "m"], ["Ishita Rao", "f"], ["Rohan Das", "m"], ["Meera Nair", "f"], ["Arjun Pillai", "m"], ["Sneha Kulkarni", "f"],
  ["Nikhil Jain", "m"], ["Pooja Reddy", "f"], ["Dev Malhotra", "m"], ["Tanvi Joshi", "f"], ["Yash Sinha", "m"], ["Ananya Iyer", "f"], ["Om Patil", "m"], ["Riya Gupta", "f"],
  ["Sahil Khanna", "m"], ["Kavya Menon", "f"], ["Aditya Bose", "m"], ["Sara Khan", "f"], ["Vivek Chauhan", "m"], ["Nisha Agarwal", "f"], ["Harsh Vardhan", "m"], ["Zoya Mirza", "f"],
  ["Pranav Kulkarni", "m"], ["Neha Bhatt", "f"], ["Rahul Tiwari", "m"], ["Simran Kaur", "f"], ["Manav Arora", "m"], ["Aisha Siddiqui", "f"],
];
const COLLEGES = ["Final year, CSE", "Pre-final year, IT", "Final year, ECE", "MCA, 2nd year", "Graduated 2026, CSE", "Final year, Mechanical"];
const handle = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, ".");
const phone = (i: number) => `+91 9${String(812_345_670 + i * 7_919).slice(0, 4)} ${String(10_000 + ((i * 3_571) % 89_999)).padStart(5, "0")}`;

export const users: AUser[] = [
  ...PEOPLE.map(([name, g], i): AUser => ({
    id: `u${i + 1}`,
    name,
    email: `${handle(name)}@example.com`,
    phone: phone(i),
    role: "student",
    status: i === 6 ? "suspended" : i % 11 === 9 ? "unverified" : "active",
    college: COLLEGES[i % COLLEGES.length],
    joinedDays: 2 + ((i * 13) % 160),
    activeDays: i % 7 === 3 ? 12 + i : i % 4,
    seed: g === "m" ? BOY(i) : GIRL(i),
  })),
  ...TUTORS.map((t, i): AUser => ({ id: `ut${i + 1}`, name: t.name, email: `${handle(t.name)}@example.com`, phone: phone(40 + i), role: "tutor", status: "active", college: t.headline, joinedDays: 200 + i * 30, activeDays: i % 3, seed: t.avatarSeed })),
  ...Object.entries(STAFF_ACCOUNTS).map(([email, s], i): AUser => ({ id: `us${i + 1}`, name: s.name, email, phone: phone(60 + i), role: "admin", status: "active", college: ROLE_LABEL[s.role], joinedDays: 400, activeDays: 0, seed: s.seed })),
];
export const getUser = (id: string) => users.find((u) => u.id === id);
export const students = users.filter((u) => u.role === "student");

/* ───────── batches across the catalog ───────── */
export type ABatch = Batch & { course: Course; minStudents: number; filled: number };
export const allBatches: ABatch[] = COURSES.flatMap((c) => c.batches.map((b) => ({ ...b, course: c, minStudents: 20, filled: b.seatsTotal - b.seatsLeft })));
export const getABatch = (id: string) => allBatches.find((b) => b.id === id);
export const batchLabel = (b: ABatch) => `${b.course.title} · ${new Date(b.start).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;

/* ───────── orders and payments ───────── */
export type OrderStatus = "created" | "paid" | "failed" | "expired" | "refunded";
export type AOrder = { id: string; userId: string; batchId: string; amountPaise: number; status: OrderStatus; method: "UPI" | "Card" | "Netbanking"; gatewayId: string; hoursAgo: number; coupon?: string; mismatch?: boolean; webhookStuck?: boolean };
const METHODS = ["UPI", "UPI", "Card", "UPI", "Netbanking"] as const;
const STATUSES: OrderStatus[] = ["paid", "paid", "paid", "failed", "paid", "paid", "expired", "paid", "created", "paid", "refunded", "paid"];
const live = allBatches.filter((b) => b.course.status === "active" && b.filled > 0);
export const orders: AOrder[] = students.flatMap((u, i) => {
  const b = live[(i * 5) % live.length];
  const status = STATUSES[i % STATUSES.length];
  const coupon = i % 4 === 1 ? "PLACED10" : i % 9 === 4 ? "FIRST500" : undefined;
  const amount = coupon === "PLACED10" ? Math.round(b.pricePaise * 0.9) : coupon === "FIRST500" ? b.pricePaise - 50_000 : b.pricePaise;
  const o: AOrder = {
    id: `ord_${(4_820_000 + i * 7_31).toString(36).toUpperCase()}`,
    userId: u.id,
    batchId: b.id,
    amountPaise: amount,
    status,
    method: METHODS[i % METHODS.length],
    gatewayId: status === "created" || status === "expired" ? "—" : `pay_${(9_100_000 + i * 104_729).toString(36)}`,
    hoursAgo: 1 + ((i * 17) % 400),
    coupon,
    mismatch: i === 8 || i === 15, // gateway says paid, our record does not (created / failed)
    webhookStuck: i === 20,
  };
  return i % 5 === 2 ? [o, { ...o, id: `${o.id}R`, status: "failed" as const, gatewayId: `pay_${(7_300_000 + i).toString(36)}`, hoursAgo: o.hoursAgo + 1, mismatch: false, webhookStuck: false }] : [o];
});
export const ordersOf = (userId: string) => orders.filter((o) => o.userId === userId);

/* ───────── refunds ───────── */
export const REFUND_WINDOW_DAYS = 7;
export const REFUND_MAX_CLASSES = 3;
export type RefundStatus = "waiting" | "processing" | "refunded" | "rejected";
export type ARefund = { id: string; orderId: string; reason: string; classesAttended: number; classesHeld: number; daysSince: number; hoursAgo: number; status: RefundStatus; amountPaise?: number; note?: string };
const paidOrders = orders.filter((o) => o.status === "paid");
export const refunds: ARefund[] = [
  { id: "rf1", orderId: paidOrders[1].id, reason: "Bought the wrong batch", classesAttended: 0, classesHeld: 1, daysSince: 2, hoursAgo: 5, status: "waiting" },
  { id: "rf2", orderId: paidOrders[4].id, reason: "Class timing does not suit me", classesAttended: 2, classesHeld: 3, daysSince: 5, hoursAgo: 20, status: "waiting" },
  { id: "rf3", orderId: paidOrders[7].id, reason: "Course was not what I expected", classesAttended: 5, classesHeld: 6, daysSince: 12, hoursAgo: 30, status: "waiting" },
  { id: "rf4", orderId: paidOrders[9].id, reason: "Medical reasons", classesAttended: 1, classesHeld: 4, daysSince: 9, hoursAgo: 52, status: "waiting" },
  { id: "rf5", orderId: paidOrders[11].id, reason: "Found a job already", classesAttended: 0, classesHeld: 0, daysSince: 1, hoursAgo: 80, status: "refunded", amountPaise: paidOrders[11].amountPaise },
];
export function refundRule(r: Pick<ARefund, "daysSince" | "classesAttended">) {
  const inWindow = r.daysSince <= REFUND_WINDOW_DAYS;
  const fewClasses = r.classesAttended < REFUND_MAX_CLASSES;
  if (inWindow && fewClasses) return { ok: true, text: `Within ${REFUND_WINDOW_DAYS} days and under ${REFUND_MAX_CLASSES} classes: full refund` };
  if (!inWindow) return { ok: false, text: `Outside the ${REFUND_WINDOW_DAYS}-day window` };
  return { ok: false, text: `Attended ${REFUND_MAX_CLASSES} or more classes` };
}

/* ───────── tutors, applications ───────── */
export type ATutor = { slug: string; name: string; seed: number; rating: number; batches: number; students: number; earningsPaise: number; commission: number; status: "active" | "paused"; missed: number };
export const DEFAULT_COMMISSION = 20;
export const adminTutors: ATutor[] = TUTORS.map((t, i) => {
  const mine = allBatches.filter((b) => b.course.tutor === t.slug && b.course.status === "active");
  return {
    slug: t.slug,
    name: t.name,
    seed: t.avatarSeed,
    rating: t.rating,
    batches: mine.length,
    students: t.students,
    earningsPaise: mine.reduce((s, b) => s + b.filled * b.pricePaise, 0) * 0.78,
    commission: i === 0 ? 18 : DEFAULT_COMMISSION,
    status: i === 5 ? "paused" : "active",
    missed: [0, 1, 0, 2, 0, 3][i] ?? 0,
  };
});

export type AppStatus = "new" | "review" | "info" | "approved" | "rejected";
export type Application = {
  id: string;
  name: string;
  email: string;
  seed: number;
  status: AppStatus;
  daysAgo: number;
  headline: string;
  years: number;
  experience: string[];
  subjects: string[];
  sampleTopic: string;
  demoUrl: string;
  resume: string;
  linkedin: string;
  scores?: { clarity: number; depth: number; delivery: number };
  notes: string[];
};
export const applications: Application[] = [
  { id: "ap1", name: "Tanya Bhosale", email: "pending@demo.in", seed: GIRL(6), status: "review", daysAgo: 11, headline: "Backend engineer who loves teaching SQL", years: 5, experience: ["Backend engineer at a logistics startup", "Ran a college coding club for 2 years"], subjects: ["SQL", "Core CS"], sampleTopic: "Window functions without the fear", demoUrl: "https://video.example.com/demo/tanya", resume: "tanya-bhosale-resume.pdf", linkedin: "https://linkedin.com/in/example-tanya", scores: { clarity: 4, depth: 4, delivery: 3 }, notes: ["Strong examples. Pace a bit fast in minute 6."] },
  { id: "ap2", name: "Rehan Qadri", email: "rehan.qadri@example.com", seed: BOY(5), status: "new", daysAgo: 1, headline: "Competitive programmer, 2 years teaching", years: 3, experience: ["SDE at a fintech company", "Problem setter for college contests"], subjects: ["DSA"], sampleTopic: "Binary search on the answer", demoUrl: "https://video.example.com/demo/rehan", resume: "rehan-qadri-cv.pdf", linkedin: "", notes: [] },
  { id: "ap3", name: "Lavanya Krishnan", email: "lavanya.k@example.com", seed: GIRL(2), status: "new", daysAgo: 2, headline: "Aptitude trainer for 6 years", years: 6, experience: ["Placement trainer at two engineering colleges"], subjects: ["Aptitude"], sampleTopic: "Time and work in 10 minutes", demoUrl: "https://video.example.com/demo/lavanya", resume: "lavanya-resume.pdf", linkedin: "https://linkedin.com/in/example-lavanya", notes: [] },
  { id: "ap4", name: "Gaurav Mishra", email: "gaurav.m@example.com", seed: BOY(2), status: "info", daysAgo: 6, headline: "System design for juniors", years: 8, experience: ["Staff engineer, e-commerce platform"], subjects: ["System Design"], sampleTopic: "Designing a URL shortener", demoUrl: "", resume: "gaurav-mishra.pdf", linkedin: "", notes: ["Asked for a demo video, none attached."] },
  { id: "ap5", name: "Fatima Sheikh", email: "fatima.s@example.com", seed: GIRL(1), status: "approved", daysAgo: 20, headline: "HR interviews, from the other side of the table", years: 9, experience: ["Talent acquisition lead"], subjects: ["HR & Behavioral"], sampleTopic: "Tell me about yourself", demoUrl: "https://video.example.com/demo/fatima", resume: "fatima-cv.pdf", linkedin: "", scores: { clarity: 5, depth: 4, delivery: 5 }, notes: [] },
  { id: "ap6", name: "Sameer Joshi", email: "sameer.j@example.com", seed: BOY(6), status: "rejected", daysAgo: 25, headline: "Crack any interview in 7 days", years: 1, experience: ["Freelance trainer"], subjects: ["DSA"], sampleTopic: "Arrays", demoUrl: "https://video.example.com/demo/sameer", resume: "sameer.pdf", linkedin: "", notes: ["Claims we cannot verify. Demo audio poor."] },
];

/* ───────── courses ───────── */
export type ACourseStatus = "draft" | "pending" | "published" | "archived";
export type ACourse = { id: string; title: string; tutor: string; category: string; pricePaise: number; rating: number; students: number; status: ACourseStatus; slug: string; submittedDays?: number };
export const adminCourses: ACourse[] = [
  ...COURSES.map((c): ACourse => ({ id: c.slug, slug: c.slug, title: c.title, tutor: getTutor(c.tutor)?.name ?? "", category: c.category, pricePaise: c.pricePaise, rating: c.rating, students: c.students, status: c.status === "archived" ? "archived" : "published" })),
  ...tutorCourses.filter((c) => c.status === "pending" || c.status === "draft").map((c): ACourse => ({ id: c.id, slug: c.slug, title: c.title, tutor: "Neha Kapoor", category: c.category, pricePaise: c.pricePaise, rating: 0, students: 0, status: c.status as ACourseStatus, submittedDays: c.status === "pending" ? 1 : undefined })),
  { id: "pc1", slug: "aptitude-shortcuts", title: "Aptitude shortcuts that actually work", tutor: "Rohit Mehra", category: "Aptitude", pricePaise: 199_900, rating: 0, students: 0, status: "pending", submittedDays: 3 },
];
/* Course data the review page previews, for courses a tutor submitted */
export type ReviewCourse = Pick<TCourse, "title" | "short" | "category" | "level" | "language" | "pricePaise" | "learn" | "faqs" | "demoUrl" | "thumb"> & { tutor: string; modules: { title: string; lectures: { title: string; mins: number }[] }[]; prereqs: string[] };
export function reviewData(id: string): ReviewCourse | null {
  const t = tutorCourses.find((c) => c.id === id);
  if (t) return { ...t, tutor: "Neha Kapoor" };
  if (id === "pc1") {
    const base = getCourse("quant-and-reasoning")!;
    return { title: "Aptitude shortcuts that actually work", short: "Speed tricks for percentages, ratios and time-work, with timed drills.", category: "Aptitude", level: "Beginner", language: "Hinglish", pricePaise: 199_900, learn: base.learn, faqs: [], demoUrl: "", thumb: "", tutor: "Rohit Mehra", modules: base.syllabus.slice(0, 2).map((m) => ({ title: m.title, lectures: m.lectures })), prereqs: [] };
  }
  const c = getCourse(id);
  return c ? { title: c.title, short: c.short, category: c.category, level: c.level, language: c.language, pricePaise: c.pricePaise, learn: c.learn, faqs: [], demoUrl: "https://video.example.com/demo", thumb: c.tone, tutor: getTutor(c.tutor)?.name ?? "", modules: c.syllabus, prereqs: c.prereqs } : null;
}

/* ───────── live classes today (minutes from now; negative = already started) ───────── */
export type LiveStatus = "live" | "delayed" | "scheduled" | "done";
export type ALive = { id: string; batchId: string; title: string; tutor: string; startMin: number; mins: number; status: LiveStatus; viewers: number; health: 0 | 1 | 2 | 3 };
export const liveToday: ALive[] = [
  { id: "lv1", batchId: live[0].id, title: "Sliding window patterns", tutor: "Neha Kapoor", startMin: -34, mins: 90, status: "live", viewers: 47, health: 3 },
  { id: "lv2", batchId: live[1].id, title: "Percentages, fast", tutor: "Rohit Mehra", startMin: -12, mins: 60, status: "live", viewers: 31, health: 1 },
  { id: "lv3", batchId: live[2].id, title: "Caching basics", tutor: "Arjun Rao", startMin: -18, mins: 90, status: "delayed", viewers: 22, health: 0 },
  { id: "lv4", batchId: live[3].id, title: "STAR answers that land", tutor: "Priya Shah", startMin: 95, mins: 60, status: "scheduled", viewers: 0, health: 0 },
  { id: "lv5", batchId: live[4].id, title: "Normalisation in practice", tutor: "Karan Iyer", startMin: -200, mins: 90, status: "done", viewers: 58, health: 3 },
];

/* ───────── coupons ───────── */
export type Coupon = { code: string; type: "percent" | "fixed"; value: number; maxUses: number; perStudent: number; minPaise: number; fromDay: number; toDay: number; courses: string[]; firstTime: boolean; uses: number; status: "active" | "paused" };
export const coupons: Coupon[] = [
  { code: "PLACED10", type: "percent", value: 10, maxUses: 1000, perStudent: 1, minPaise: 0, fromDay: -60, toDay: 30, courses: [], firstTime: false, uses: orders.filter((o) => o.coupon === "PLACED10").length + 212, status: "active" },
  { code: "FIRST500", type: "fixed", value: 50_000, maxUses: 500, perStudent: 1, minPaise: 299_900, fromDay: -30, toDay: 60, courses: [], firstTime: true, uses: orders.filter((o) => o.coupon === "FIRST500").length + 87, status: "active" },
  { code: "DIWALI25", type: "percent", value: 25, maxUses: 300, perStudent: 1, minPaise: 0, fromDay: -70, toDay: -40, courses: [], firstTime: false, uses: 300, status: "active" },
  { code: "SQLWEEK", type: "fixed", value: 30_000, maxUses: 100, perStudent: 1, minPaise: 0, fromDay: -5, toDay: 9, courses: ["sql-for-interviews"], firstTime: false, uses: 14, status: "paused" },
];
export const couponState = (c: Coupon) => (c.status === "paused" ? "paused" : c.toDay < 0 || c.uses >= c.maxUses ? "ended" : c.fromDay > 0 ? "scheduled" : "active");

/* ───────── payout statements ───────── */
export type Statement = { id: string; tutor: string; period: string; gross: number; refunds: number; fees: number; commission: number; net: number; status: "draft" | "approved" | "paid"; ref?: string };
export function makeStatement(t: ATutor, period: string, k: number, status: Statement["status"], ref?: string): Statement {
  const gross = Math.round((t.earningsPaise / 0.78 / 4) * k);
  const refunds = Math.round(gross * 0.02);
  const fees = Math.round((gross - refunds) * 0.02);
  const commission = Math.round((gross - refunds) * (t.commission / 100));
  return { id: `ST-${t.slug.slice(0, 3).toUpperCase()}-${period.replace(/\D/g, "")}`, tutor: t.slug, period, gross, refunds, fees, commission, net: gross - refunds - fees - commission, status, ref };
}
export const statements: Statement[] = adminTutors.flatMap((t, i) => [
  makeStatement(t, "1 to 15 Dec 2026", 0.9 + i * 0.05, i < 2 ? "approved" : "draft"),
  makeStatement(t, "16 to 30 Nov 2026", 1.1 - i * 0.04, "paid", `UTR 44${13 + i} 88${22 + i} 09${17 + i}`),
]);

/* ───────── reviews ───────── */
export type AReview = { id: string; course: string; student: string; seed: number; rating: number; text: string; status: "pending" | "reported" | "approved" | "hidden"; report?: string; daysAgo: number; reply?: string };
export const adminReviews: AReview[] = [
  { id: "rv1", course: "dsa-placement-sprint", student: "Kabir Shah", seed: BOY(2), rating: 5, text: "The DP week finally made sense. Recordings were up the same night.", status: "pending", daysAgo: 0 },
  { id: "rv2", course: "quant-and-reasoning", student: "Pooja Reddy", seed: GIRL(9), rating: 2, text: "Too fast for beginners and the tutor skipped doubts twice.", status: "pending", daysAgo: 1 },
  { id: "rv3", course: "system-design-for-freshers", student: "Dev Malhotra", seed: BOY(10), rating: 1, text: "Waste of money!!! Join my channel for free notes instead.", status: "reported", report: "Spam or advertising", daysAgo: 2 },
  { id: "rv4", course: "hr-and-behavioral-lab", student: "Zoya Mirza", seed: GIRL(11), rating: 4, text: "Mock HR rounds were great. Would love more slots.", status: "pending", daysAgo: 3 },
  { id: "rv5", course: "dsa-from-zero", student: "Sahil Khanna", seed: BOY(8), rating: 3, text: "Good content, but the tutor was rude when I asked a basic question.", status: "reported", report: "Mentions tutor behaviour", daysAgo: 4 },
  { id: "rv6", course: "core-cs-crash-course", student: "Nisha Agarwal", seed: GIRL(10), rating: 5, text: "OS and DBMS in one place, finally.", status: "approved", daysAgo: 9 },
];

/* ───────── content (CMS) ───────── */
export type CmsBlock = { id: string; label: string; kind: "bar" | "banner" | "page" | "faq" | "testimonial" | "sections"; body: string; on: boolean };
export const cmsSeed: CmsBlock[] = [
  { id: "bar", label: "Announcement bar", kind: "bar", body: "New January batches are open. Seats fill fast.", on: true },
  { id: "banner-1", label: "Home hero banner", kind: "banner", body: "## Crack placements with live classes\nSmall batches, real tutors, weekly rhythm.", on: true },
  { id: "banner-2", label: "Offer banner", kind: "banner", body: "**10% off** any course with code PLACED10", on: false },
  { id: "sections", label: "Home page sections", kind: "sections", body: "Hero\nUpcoming batches\nCategories\nTutors\nTestimonials\nFAQ", on: true },
  { id: "faq", label: "Home FAQs", kind: "faq", body: HOME_FAQ.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n"), on: true },
  { id: "testimonials", label: "Testimonials", kind: "testimonial", body: TESTIMONIALS.map((t) => `${t.name}: ${t.text}`).join("\n\n"), on: true },
  { id: "about", label: "About page", kind: "page", body: "## About us\nWe help students get placed with live, small-batch classes taught by working engineers.", on: true },
  { id: "terms", label: "Terms of service", kind: "page", body: "## Terms\nBy creating an account you agree to these terms.", on: true },
  { id: "privacy", label: "Privacy policy", kind: "page", body: "## Privacy\nWe collect only what we need to run your classes.", on: true },
  { id: "refund", label: "Refund policy", kind: "page", body: `## Refunds\nWithin ${REFUND_WINDOW_DAYS} days of your batch start date, as long as you have attended fewer than ${REFUND_MAX_CLASSES} live classes.`, on: true },
];

/* ───────── broadcasts ───────── */
export type Channel = "Email" | "WhatsApp" | "In-app";
export type Broadcast = { id: string; title: string; channels: Channel[]; audience: string; daysAgo: number; status: "sent" | "scheduled"; sent: number; delivered: number; opened: number; clicked: number };
export const broadcasts: Broadcast[] = [
  { id: "bc1", title: "January batches are open", channels: ["Email", "WhatsApp"], audience: "All students", daysAgo: 3, status: "sent", sent: 2410, delivered: 2342, opened: 1288, clicked: 402 },
  { id: "bc2", title: "Class moved to 8 PM tonight", channels: ["WhatsApp", "In-app"], audience: "Batch: DSA placement sprint · Dec", daysAgo: 6, status: "sent", sent: 51, delivered: 51, opened: 49, clicked: 12 },
  { id: "bc3", title: "We miss you: 3 free recordings", channels: ["Email"], audience: "Inactive students (30 days)", daysAgo: 12, status: "sent", sent: 640, delivered: 611, opened: 190, clicked: 44 },
];
export const AUDIENCES = ["All students", "All tutors", "Inactive students (30 days)", ...COURSES.filter((c) => c.status === "active").slice(0, 6).map((c) => `Course: ${c.title}`)];
export const audienceSize = (a: string) => (a === "All students" ? 2410 : a === "All tutors" ? TUTORS.length : a.startsWith("Inactive") ? 640 : 120 + (a.length * 7) % 300);
export const WA_TEMPLATES = ["class_reminder_v2", "batch_open_v1", "payment_received_v1", "general_update_v3"];

/* ───────── support tickets ───────── */
export type Priority = "low" | "normal" | "high" | "urgent";
export type Ticket = { id: string; userId: string; subject: string; category: string; priority: Priority; status: "open" | "pending" | "closed"; hoursAgo: number; assignee?: string; orderId?: string; source: "app" | "contact form"; thread: { from: "user" | "agent"; text: string; ago: string }[] };
export const tickets: Ticket[] = [
  { id: "TK-2051", userId: "u9", subject: "Paid but not enrolled", category: "Payments", priority: "urgent", status: "open", hoursAgo: 2, orderId: orders.find((o) => o.mismatch)?.id, source: "app", thread: [{ from: "user", text: "Money left my account 2 hours ago but the course is not showing. Please help, class is tonight.", ago: "2h ago" }] },
  { id: "TK-2049", userId: "u4", subject: "Cannot hear the tutor", category: "Live class", priority: "high", status: "open", hoursAgo: 5, source: "app", thread: [{ from: "user", text: "Audio keeps dropping in the live class on my phone.", ago: "5h ago" }] },
  { id: "TK-2046", userId: "u12", subject: "Change my batch to weekend", category: "Batches", priority: "normal", status: "pending", hoursAgo: 26, assignee: "Farhan Ali", source: "app", thread: [{ from: "user", text: "Can I move to the weekend batch?", ago: "1d ago" }, { from: "agent", text: "Checking seats for you. Will confirm by evening.", ago: "20h ago" }] },
  { id: "TK-2040", userId: "u15", subject: "Invoice with GST number", category: "Payments", priority: "low", status: "open", hoursAgo: 49, source: "contact form", thread: [{ from: "user", text: "Please share an invoice with my college GSTIN.", ago: "2d ago" }] },
  { id: "TK-2031", userId: "u2", subject: "Certificate name spelling", category: "Certificates", priority: "normal", status: "closed", hoursAgo: 120, assignee: "Aditi Rao", source: "app", thread: [{ from: "user", text: "My name is misspelled.", ago: "5d ago" }, { from: "agent", text: "Fixed and reissued. The verify link stays the same.", ago: "4d ago" }] },
];
export const REPLY_TEMPLATES = [
  ["Payment checking", "Thanks for flagging this. I am checking with our payment partner and will update you within 2 hours."],
  ["Refund timeline", "Your refund is approved. It reaches your original payment method in 5 to 7 working days."],
  ["Batch change", "Done. You are now in the new batch. Your progress and recordings carry over."],
  ["Audio tips", "Please switch to the 'Low data' option in the player and close other apps. Recordings are up the same night."],
] as const;

/* ───────── audit log seed ───────── */
export type AuditEntry = { id: string; who: string; action: string; target: string; before?: string; after?: string; ip: string; minsAgo: number };
export const auditSeed: AuditEntry[] = [
  { id: "a1", who: "Aditi Rao", action: "Approved refund", target: "rf5", before: "waiting", after: "refunded (full)", ip: "103.21.58.12", minsAgo: 80 * 60 },
  { id: "a2", who: "Aditi Rao", action: "Changed commission", target: "Neha Kapoor", before: "20%", after: "18%", ip: "103.21.58.12", minsAgo: 3 * 1440 },
  { id: "a3", who: "Farhan Ali", action: "Manual enrollment", target: "Ishita Rao → b2", before: "—", after: "enrolled (reason: paid by bank transfer)", ip: "49.36.112.4", minsAgo: 4 * 1440 },
  { id: "a4", who: "Aditi Rao", action: "Changed setting", target: "Refund window", before: "5 days", after: "7 days", ip: "103.21.58.12", minsAgo: 9 * 1440 },
  { id: "a5", who: "Aditi Rao", action: "Marked payout paid", target: "ST-NEH-1630112026", before: "approved", after: "paid (UTR 4413 8822 0917)", ip: "103.21.58.12", minsAgo: 8 * 1440 },
];

/* ───────── team ───────── */
export type Member = { id: string; name: string; email: string; role: StaffRole; status: "active" | "invited" | "deactivated"; lastLoginHours?: number; seed: number };
export const team: Member[] = [
  { id: "m1", name: "Aditi Rao", email: "admin@demo.in", role: "owner", status: "active", lastLoginHours: 0, seed: GIRL(3) },
  { id: "m2", name: "Farhan Ali", email: "support@demo.in", role: "support", status: "active", lastLoginHours: 3, seed: BOY(4) },
  { id: "m3", name: "Kriti Saxena", email: "kriti.s@example.com", role: "manager", status: "active", lastLoginHours: 30, seed: GIRL(7) },
  { id: "m4", name: "Joel D'Souza", email: "joel.d@example.com", role: "support", status: "invited", seed: BOY(7) },
];

/* ───────── platform settings ───────── */
export const settingsSeed = {
  name: BRAND,
  supportEmail: "help@example.com",
  supportPhone: "+91 90000 00000",
  gstin: "29ABCDE1234F1Z5",
  legalName: "Example Learning Pvt Ltd",
  commission: DEFAULT_COMMISSION,
  refundDays: REFUND_WINDOW_DAYS,
  refundClasses: REFUND_MAX_CLASSES,
  attendancePct: 60,
  certMinAttendance: 75,
  certMinAssignments: 80,
  retentionDays: 365,
  aiDailyLimit: 20,
  aiMonthlyBudget: 15_000,
  flags: { aiDoubts: true, mockInterview: true, resumeReview: true, referrals: true, liveKit: false } as Record<string, boolean>,
  maintenance: false,
  maintenanceUntil: "", // local date-time the site is expected back (shown on the maintenance page)
  maintenanceNote: "",
};
export type PlatformSettings = typeof settingsSeed;
export const PROVIDERS = [
  { name: "Payments gateway", status: "connected", note: "Live keys · webhook verified 4 min ago" },
  { name: "Email", status: "connected", note: "Domain verified" },
  { name: "WhatsApp", status: "warning", note: "1 template waiting for approval" },
  { name: "Video (live)", status: "connected", note: "Ingest healthy" },
  { name: "Replays storage", status: "connected", note: "62% of plan used" },
] as const;

/* ───────── analytics series (deterministic) ───────── */
export const series = (n: number, base: number, swing: number, seed = 1) => Array.from({ length: n }, (_, i) => Math.round(base + Math.sin((i + seed) * 0.9) * swing + (i * swing) / n + ((i * 37 + seed * 11) % 7) * (swing / 10)));

/* Daily platform totals for the last 90 days, oldest first. Cards and charts read the same arrays so they agree. */
export const DAYS_KEPT = 90;
export const dailyRevenue = series(DAYS_KEPT, 9_000_000, 3_000_000, 2); // paise
export const dailyEnrollments = series(DAYS_KEPT, 18, 7, 3);
export const dailySignups = series(DAYS_KEPT, 45, 15, 5);
export const sumLast = (a: number[], n: number) => a.slice(-n).reduce((s, v) => s + v, 0);
export const getCourseTitle = (slug: string) => getCourse(slug)?.title ?? slug;
export const COURSES_FOR_COUPONS = COURSES.filter((c) => c.status === "active").map((c) => ({ slug: c.slug, title: c.title }));
