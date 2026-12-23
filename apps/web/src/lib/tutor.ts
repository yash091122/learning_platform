/* Tutor-app mock data for Part E. Replaced by /api/v1 calls when the API lands.
   The signed-in tutor is Neha Kapoor; the API only ever returns her own courses, batches and students.
   Times are day offsets from today + "HH:mm" (IST), turned into dates on the client only. */

import { BOY, GIRL } from "./avatars";
import { getCourse, getTutor, type Category, type Language, type Level } from "./catalog";
import { at } from "./student";

export const ME = getTutor("neha-kapoor")!;
export const COMMISSION = 0.2; // platform share of each sale
export const GATEWAY_FEE = 0.02; // payment gateway fee on each sale
export const GO_LIVE_EARLY_MS = 15 * 60 * 1000;

/* ───────── courses ───────── */
export type CourseStatus = "draft" | "pending" | "published" | "rejected" | "archived";
export type Lecture = { id: string; title: string; desc: string; mins: number };
export type Module = { id: string; title: string; lectures: Lecture[] };
export type TCourse = {
  id: string;
  title: string;
  short: string;
  category: Category;
  level: Level;
  language: Language;
  tags: string[];
  status: CourseStatus;
  reason?: string; // why the admin rejected it
  rating: number;
  students: number;
  pricePaise: number;
  earlyPaise: number;
  earlyEnds: string;
  thumb: string; // tone name used for the generated cover
  demoUrl: string;
  learn: string[];
  forWho: string[];
  prereqs: string[];
  faqs: { q: string; a: string }[];
  slug: string;
  seoTitle: string;
  seoDesc: string;
  modules: Module[];
  updated: string;
};

const uid = (p: string, i: number, j = 0) => `${p}-${i}-${j}`;
function fromCatalog(slug: string, id: string, status: CourseStatus): TCourse {
  const c = getCourse(slug)!;
  return {
    id,
    title: c.title,
    short: c.short,
    category: c.category,
    level: c.level,
    language: c.language,
    tags: [c.category, c.level],
    status,
    rating: c.rating,
    students: c.students,
    pricePaise: c.pricePaise,
    earlyPaise: Math.round(c.pricePaise * 0.9),
    earlyEnds: "2026-12-31",
    thumb: c.tone,
    demoUrl: "",
    learn: c.learn,
    forWho: c.forWho,
    prereqs: c.prereqs,
    faqs: [{ q: "Are classes recorded?", a: "Yes. Every class is recorded and ready within a few hours." }],
    slug: c.slug,
    seoTitle: `${c.title} | Live placement course`,
    seoDesc: c.short,
    modules: c.syllabus.map((m, i) => ({ id: uid(id, i), title: m.title, lectures: m.lectures.map((l, j) => ({ id: uid(id, i, j + 1), title: l.title, desc: "", mins: l.mins })) })),
    updated: "3 days ago",
  };
}
const blank = (id: string, title: string, status: CourseStatus, extra: Partial<TCourse> = {}): TCourse => ({
  id,
  title,
  short: "",
  category: "DSA",
  level: "Intermediate",
  language: "English",
  tags: [],
  status,
  rating: 0,
  students: 0,
  pricePaise: 0,
  earlyPaise: 0,
  earlyEnds: "",
  thumb: "violet",
  demoUrl: "",
  learn: [],
  forWho: [],
  prereqs: [],
  faqs: [],
  slug: "",
  seoTitle: "",
  seoDesc: "",
  modules: [],
  updated: "Just now",
  ...extra,
});

export const tutorCourses: TCourse[] = [
  fromCatalog("dsa-placement-sprint", "tc1", "published"),
  fromCatalog("dsa-from-zero", "tc2", "published"),
  blank("tc3", "Graph algorithms deep dive", "draft", {
    short: "BFS to max-flow, with the patterns interviewers love.",
    category: "DSA",
    level: "Advanced",
    tags: ["Graphs"],
    pricePaise: 399900,
    modules: [{ id: "tc3-0", title: "Foundations", lectures: [{ id: "tc3-0-1", title: "Representations", desc: "Lists, matrices and when to use which", mins: 60 }] }],
    updated: "Yesterday",
  }),
  {
    ...fromCatalog("dsa-placement-sprint", "tc4", "pending"),
    title: "Mock interview marathon",
    short: "Six full mock rounds with written feedback after each.",
    slug: "mock-interview-marathon",
    students: 0,
    rating: 0,
    updated: "2 days ago",
  },
  blank("tc5", "Competitive programming basics", "rejected", {
    short: "Contest strategy for beginners.",
    reason: "The syllabus overlaps a lot with DSA placement sprint. Please focus it on contest-only topics (fast I/O, bit tricks, number theory) and resubmit.",
    pricePaise: 299900,
    tags: ["Contests"],
    updated: "5 days ago",
  }),
  { ...fromCatalog("campus-placement-starter", "tc6", "archived"), updated: "Last year" },
];
export const getTCourse = (id: string) => tutorCourses.find((c) => c.id === id);

/* What must be filled before "Submit for approval" */
export function courseChecklist(c: TCourse) {
  const lectures = c.modules.reduce((n, m) => n + m.lectures.length, 0);
  return [
    { label: "Title and short description", ok: c.title.trim().length >= 5 && c.short.trim().length >= 20, tab: "Basics" },
    { label: "At least 2 modules and 6 lectures", ok: c.modules.length >= 2 && lectures >= 6, tab: "Syllabus" },
    { label: "Price set", ok: c.pricePaise >= 9900, tab: "Pricing" },
    { label: "Cover image", ok: !!c.thumb, tab: "Media" },
    { label: "3 things students will learn", ok: c.learn.filter(Boolean).length >= 3, tab: "Details" },
    { label: "URL slug", ok: /^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug), tab: "SEO" },
  ] as const;
}

/* ───────── batches ───────── */
export type BatchStatus = "draft" | "upcoming" | "ongoing" | "completed";
export type TBatch = {
  id: string;
  courseId: string;
  name: string;
  status: BatchStatus;
  days: number[]; // 0 = Sun
  time: string; // IST "HH:mm"
  durationMin: number;
  startDay: number; // offset from today
  weeks: number;
  seatsTotal: number;
  seatsFilled: number;
  minStudents: number;
  pricePaise: number;
};
export const tutorBatches: TBatch[] = [
  { id: "tb1", courseId: "tc1", name: "Dec evening batch", status: "ongoing", days: [1, 3, 5], time: "19:00", durationMin: 90, startDay: -26, weeks: 8, seatsTotal: 60, seatsFilled: 51, minStudents: 20, pricePaise: 499900 },
  { id: "tb2", courseId: "tc2", name: "Hindi weekend batch", status: "ongoing", days: [0, 3, 5], time: "21:00", durationMin: 60, startDay: -12, weeks: 6, seatsTotal: 40, seatsFilled: 33, minStudents: 15, pricePaise: 349900 },
  { id: "tb3", courseId: "tc1", name: "Jan weekday batch", status: "upcoming", days: [1, 3, 5], time: "19:00", durationMin: 90, startDay: 22, weeks: 8, seatsTotal: 60, seatsFilled: 51, minStudents: 20, pricePaise: 499900 },
  { id: "tb4", courseId: "tc1", name: "Jan alternate-day batch", status: "upcoming", days: [2, 4, 6], time: "20:30", durationMin: 90, startDay: 30, weeks: 8, seatsTotal: 60, seatsFilled: 12, minStudents: 20, pricePaise: 499900 },
  { id: "tb5", courseId: "tc2", name: "Feb beginners batch", status: "draft", days: [1, 3, 5], time: "18:00", durationMin: 60, startDay: 50, weeks: 6, seatsTotal: 60, seatsFilled: 0, minStudents: 15, pricePaise: 349900 },
  { id: "tb6", courseId: "tc6", name: "2025 campus batch", status: "completed", days: [1, 3, 5], time: "19:00", durationMin: 60, startDay: -140, weeks: 10, seatsTotal: 80, seatsFilled: 76, minStudents: 20, pricePaise: 299900 },
];
export const getTBatch = (id: string) => tutorBatches.find((b) => b.id === id);
export const batchCourse = (b: TBatch) => getTCourse(b.courseId)!;
export const isLowEnrollment = (b: TBatch) => b.status === "upcoming" && b.seatsFilled < b.minStudents;

/* ───────── sessions (classes) ───────── */
export type SessionStatus = "scheduled" | "done" | "cancelled";
export type TSession = { id: string; batchId: string; n: number; topic: string; day: number; time: string; durationMin: number; status: SessionStatus; materials: number; attended?: number; soon?: boolean };

/* Class days follow a fixed pattern of day offsets for the ongoing batches (stand-in for real weekdays) */
const PATTERN: Record<string, number[]> = { tb1: [0, 2, 4], tb2: [0, 3, 5] };
function buildSessions(b: TBatch): TSession[] {
  const course = batchCourse(b);
  const topics = course.modules.flatMap((m) => m.lectures.map((l) => l.title));
  const out: TSession[] = [];
  let n = 0;
  for (let d = b.startDay; d <= b.startDay + b.weeks * 7 && n < 24; d++) {
    if (!PATTERN[b.id].includes(((d % 7) + 7) % 7)) continue;
    n++;
    const done = d < 0;
    out.push({
      id: `${b.id}-s${n}`,
      batchId: b.id,
      n,
      topic: n === 12 && b.id === "tb1" ? "" : (topics[n - 1] ?? `Practice set ${n - topics.length}`),
      day: d,
      time: b.time,
      durationMin: b.durationMin,
      status: done ? "done" : "scheduled",
      materials: done || d === 0 ? 2 : d > 6 ? 0 : 1 - (n % 2),
      attended: done ? Math.round(b.seatsFilled * (0.72 + ((n * 7) % 20) / 100)) : undefined,
      soon: d === 0 && b.id === "tb1",
    });
  }
  return out;
}
export const tutorSessions: TSession[] = tutorBatches.filter((b) => PATTERN[b.id]).flatMap(buildSessions);
export const getTSession = (id: string) => tutorSessions.find((s) => s.id === id);
export const sessionsOf = (batchId: string) => tutorSessions.filter((s) => s.batchId === batchId);

/* ───────── students ───────── */
export type TStudent = { id: string; name: string; seed: number; college: string; batchId: string; attendance: number; done: number; of: number; lastActive: number; progress: number; joinedLate?: boolean };
const PEOPLE: [string, "b" | "g"][] = [
  ["Aarav Verma", "b"], ["Ishita Rao", "g"], ["Kabir Shah", "b"], ["Riya Gupta", "g"], ["Om Patil", "b"], ["Meera Nair", "g"],
  ["Dev Malhotra", "b"], ["Sara Khan", "g"], ["Arjun Pillai", "b"], ["Tanvi Joshi", "g"], ["Yash Sinha", "b"], ["Ananya Iyer", "g"],
  ["Rohan Das", "b"], ["Pooja Reddy", "g"], ["Nikhil Jain", "b"], ["Sneha Kulkarni", "g"], ["Aditya Bose", "b"], ["Kavya Menon", "g"],
  ["Vivek Yadav", "b"], ["Neha Saxena", "g"], ["Harsh Agarwal", "b"], ["Diya Chawla", "g"], ["Manav Arora", "b"], ["Zoya Mirza", "g"],
];
const COLLEGES = ["NIT Trichy", "VIT Vellore", "PES University", "MIT Pune", "IIIT Hyderabad", "BITS Goa", "SRM Chennai", "DTU Delhi"];
export const tutorStudents: TStudent[] = PEOPLE.map(([name, g], i) => {
  const att = [96, 92, 88, 85, 81, 78, 74, 64, 58, 90, 94, 87][i % 12] - (i > 11 ? 3 : 0);
  return {
    id: `st${i + 1}`,
    name,
    seed: g === "b" ? BOY(i) : GIRL(i),
    college: COLLEGES[i % COLLEGES.length],
    batchId: i < 16 ? "tb1" : "tb2",
    attendance: att,
    done: Math.max(0, Math.round((att / 100) * 6) - (i % 3 === 0 ? 1 : 0)),
    of: 6,
    lastActive: [0, 0, 1, 0, 2, 5, 9, 12, 0, 1, 3, 0][i % 12],
    progress: Math.round(att * 0.62),
  };
});
export const studentsOf = (batchId: string) => tutorStudents.filter((s) => s.batchId === batchId);
export const getTStudent = (id: string) => tutorStudents.find((s) => s.id === id);

/* Who attended which class (deterministic stand-in). "late" = joined after 10 minutes. */
export type Mark = "present" | "late" | "absent";
export function markFor(st: TStudent, s: TSession): Mark {
  const h = (Number(st.id.slice(2)) * 31 + s.n * 17) % 100;
  if (h >= st.attendance) return "absent";
  return h % 9 === 0 ? "late" : "present";
}

/* ───────── assignments and submissions ───────── */
export type TAssignment = { id: string; batchId: string; title: string; dueDay: number; dueTime: string; maxMarks: number; latePolicy: "none" | "penalty" | "allowed"; rubric: { label: string; max: number }[]; instructions: string };
export const tutorAssignments: TAssignment[] = [
  { id: "ta1", batchId: "tb1", title: "Linked list reversal in k-groups", dueDay: -3, dueTime: "23:59", maxMarks: 20, latePolicy: "penalty", rubric: [{ label: "Correctness", max: 10 }, { label: "Complexity", max: 5 }, { label: "Code clarity", max: 5 }], instructions: "Reverse nodes in groups of k. Explain time and space." },
  { id: "ta2", batchId: "tb1", title: "Tree traversals without recursion", dueDay: 2, dueTime: "23:59", maxMarks: 10, latePolicy: "allowed", rubric: [{ label: "Correctness", max: 6 }, { label: "Explanation", max: 4 }], instructions: "Write iterative inorder, preorder and postorder." },
  { id: "ta3", batchId: "tb2", title: "Stack-based bracket checker", dueDay: -1, dueTime: "21:00", maxMarks: 10, latePolicy: "none", rubric: [{ label: "Correctness", max: 7 }, { label: "Edge cases", max: 3 }], instructions: "Check if brackets are balanced. Handle empty input." },
];
export type Submission = { id: string; assignmentId: string; studentId: string; ago: string; late: boolean; text: string; files: string[]; link?: string; marks?: number; feedback?: string };
const ANSWERS = [
  "I used an iterative approach with a dummy head. For each group I check k nodes ahead, reverse them in place, then reconnect. Time O(n), space O(1).",
  "Recursive solution: reverse first k nodes, recurse on the rest. Simpler to read but uses O(n/k) stack.",
  "Counted the length first, then reversed full groups only. Left the tail as is.",
];
export const submissions: Submission[] = tutorStudents
  .filter((s) => s.batchId === "tb1")
  .slice(0, 13)
  .map((s, i): Submission => ({
    id: `sub${i + 1}`,
    assignmentId: "ta1",
    studentId: s.id,
    ago: ["4 days ago", "3 days ago", "3 days ago", "2 days ago"][i % 4],
    late: i % 5 === 4,
    text: ANSWERS[i % ANSWERS.length],
    files: i % 2 ? ["solution.py"] : ["reverse_k.cpp", "notes.pdf"],
    link: i % 3 === 0 ? "https://example.com/gist" : undefined,
    ...(i < 5 ? { marks: [18, 16, 19, 14, 17][i], feedback: "Clean work. Watch the edge case when k is larger than the list." } : {}),
  }))
  .concat(
    studentsOf("tb2").slice(0, 4).map((s, i): Submission => ({ id: `sub${20 + i}`, assignmentId: "ta3", studentId: s.id, ago: "Yesterday", late: false, text: "Pushed opening brackets, popped on closing ones and compared.", files: ["brackets.js"] })),
  );
export const FEEDBACK_TEMPLATES = ["Great work, clear and correct.", "Correct, but explain your complexity.", "Missed an edge case: empty input.", "Good start. Please handle the tail group.", "Code works; names could be clearer."];

/* ───────── tests ───────── */
export type TTest = { id: string; batchId: string; title: string; status: "draft" | "scheduled" | "live" | "finished"; questions: number; avg: number; attempts: number; topics: { topic: string; accuracy: number }[] };
export const tutorTests: TTest[] = [
  { id: "tt1", batchId: "tb1", title: "Trees mid-module check", status: "live", questions: 6, avg: 0.64, attempts: 31, topics: [{ topic: "Traversals", accuracy: 0.82 }, { topic: "BST", accuracy: 0.61 }, { topic: "LCA", accuracy: 0.38 }] },
  { id: "tt2", batchId: "tb1", title: "Arrays and hashing quiz", status: "finished", questions: 5, avg: 0.71, attempts: 48, topics: [{ topic: "Hashing", accuracy: 0.79 }, { topic: "Two pointers", accuracy: 0.74 }, { topic: "Prefix sums", accuracy: 0.55 }] },
  { id: "tt3", batchId: "tb2", title: "Stacks and queues basics", status: "scheduled", questions: 8, avg: 0, attempts: 0, topics: [] },
];

/* ───────── doubts ───────── */
export type TDoubt = { id: string; batchId: string; studentId: string; topic: string; question: string; hoursAgo: number; status: "unanswered" | "answered" | "resolved"; replies: { from: "student" | "tutor"; text: string; ago: string; image?: string }[] };
export const tutorDoubts: TDoubt[] = [
  { id: "td1", batchId: "tb1", studentId: "st3", topic: "DP", question: "In 0/1 knapsack with a 1D array, why must the inner loop go from W down to the weight?", hoursAgo: 30, status: "unanswered", replies: [] },
  { id: "td2", batchId: "tb1", studentId: "st6", topic: "Trees", question: "For LCA in a BST, can I stop as soon as the values split, even if one node is missing?", hoursAgo: 5, status: "unanswered", replies: [] },
  { id: "td3", batchId: "tb2", studentId: "st18", topic: "Stacks", question: "Is a queue made with two stacks really O(1) for every pop?", hoursAgo: 2, status: "unanswered", replies: [] },
  { id: "td4", batchId: "tb1", studentId: "st1", topic: "Linked lists", question: "Why do we need a dummy node when reversing in k-groups?", hoursAgo: 50, status: "answered", replies: [{ from: "tutor", text: "It gives the first group a 'previous' node, so you never special-case the head.", ago: "2 days ago" }] },
  { id: "td5", batchId: "tb2", studentId: "st20", topic: "Arrays", question: "Can binary search work on a rotated sorted array?", hoursAgo: 72, status: "resolved", replies: [{ from: "tutor", text: "Yes. One half is always sorted; check which one and decide where to go.", ago: "3 days ago" }, { from: "student", text: "Got it, thank you!", ago: "3 days ago" }] },
];
export const REPLY_TARGET_HOURS = 24;

/* ───────── earnings ───────── */
export function batchEarnings(b: TBatch, refunds = 0) {
  const sales = b.seatsFilled * b.pricePaise - refunds;
  const commission = Math.round(sales * COMMISSION);
  const fees = Math.round(sales * GATEWAY_FEE);
  return { students: b.seatsFilled, sales, commission, fees, refunds, net: sales - commission - fees };
}
export const REFUNDS_BY_BATCH: Record<string, number> = { tb1: 499900, tb2: 0, tb3: 499900, tb4: 0, tb6: 299900 };
export const payouts = [
  { id: "PO-2026-12A", period: "1 to 15 Dec", amountPaise: 9_843_400, status: "pending" as const, date: "Pays on 20 Dec", ref: "" },
  { id: "PO-2026-11B", period: "16 to 30 Nov", amountPaise: 11_276_200, status: "paid" as const, date: "5 Dec 2026", ref: "UTR 4413 8822 0917" },
  { id: "PO-2026-11A", period: "1 to 15 Nov", amountPaise: 8_932_000, status: "paid" as const, date: "20 Nov 2026", ref: "UTR 4410 1290 5531" },
  { id: "PO-2026-10B", period: "16 to 31 Oct", amountPaise: 7_215_800, status: "paid" as const, date: "5 Nov 2026", ref: "UTR 4407 6618 2204" },
];
export const monthlyNet = [52, 61, 58, 74, 88, 97, 112].map((k) => k * 2_000 * 100); // last 7 months, paise

/* ───────── admin announcements and the pending-approval application ───────── */
export const adminNotes = [
  { id: "ad1", text: "Payouts move to the 5th and 20th of each month from January.", ago: "Yesterday" },
  { id: "ad2", text: "New: you can now push files to students during a live class.", ago: "4 days ago" },
];
export const application = {
  submitted: "2 Dec 2026",
  steps: [
    { label: "Application received", done: true },
    { label: "Profile and documents checked", done: true },
    { label: "Demo class review", done: false },
    { label: "Approved", done: false },
  ],
};

/* ───────── time helpers (client only: pass useNow()) ───────── */
let soonAnchor = 0; // demo: today's first class starts a few minutes after the page opens, so Go Live can be tried
export function sessionStart(s: TSession, now: number) {
  if (!now) return 0;
  if (s.soon) return (soonAnchor ||= Math.ceil((now + 8 * 60_000) / 60_000) * 60_000);
  return at(now, s.day, s.time);
}
export const sessionEnd = (s: TSession, now: number) => sessionStart(s, now) + s.durationMin * 60_000;
export const canGoLive = (s: TSession, now: number) => s.status === "scheduled" && now >= sessionStart(s, now) - GO_LIVE_EARLY_MS && now <= sessionEnd(s, now);
export const nextSessionOf = (batchId: string, now: number) => sessionsOf(batchId).find((s) => s.status === "scheduled" && sessionEnd(s, now) > now);
