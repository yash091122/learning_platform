import { BOY, GIRL } from "./avatars";
/* Student-app mock data for Part D. Replaced by /api/v1 calls when the API lands.
   Times are stored relative to "today" (day offsets + "HH:mm") and turned into dates on the
   client only, because cacheComponents must not bake a date into the static page. */

import { courses, getStudentCourse, scheduleByDay, type Course, type Tone } from "./data";

/* ───────── time helpers ───────── */
export const DAY_MS = 86_400_000;
export function at(now: number, dayOffset: number, hhmm = "00:00") {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + dayOffset);
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}
/* "7:00 PM" → "19:00" */
export function to24(t: string) {
  const [, h, m, ap] = t.match(/(\d+):(\d+)\s*(AM|PM)/i) ?? [];
  if (!h) return t;
  return `${String((Number(h) % 12) + (ap.toUpperCase() === "PM" ? 12 : 0)).padStart(2, "0")}:${m}`;
}
export function untilText(ms: number) {
  const abs = Math.abs(ms);
  const m = Math.round(abs / 60000);
  const txt = m < 60 ? `${m} min` : m < 60 * 24 ? `${Math.round(m / 60)} hr` : m < 60 * 36 ? "1 day" : `${Math.round(m / 1440)} days`;
  return ms >= 0 ? `in ${txt}` : `${txt} ago`;
}
const dateFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" });
export const fmtDate = (t: number) => dateFmt.format(t);
export const fmtTime = (t: number) => timeFmt.format(t).replace(/\s/, "\u00a0");
export const fmtDateTime = (t: number) => `${dateFmt.format(t)}, ${fmtTime(t)}`;
export const clock = (secs: number) => {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, "0");
  return `${h ? `${h}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`;
};

export const courseById = (id: string) => getStudentCourse(id);
export const courseTone = (id: string): Tone => courseById(id)?.tone ?? "peach";
export const shortCourse = (id: string) =>
  ({ "dsa-mastery": "DSA mastery", "quant-aptitude": "Quant sprint", "system-design": "System design", "hr-interviews": "Interview lab", "core-cs": "Core CS", "resume-clinic": "Resume clinic" })[id] ?? id;

/* ───────── live sessions (this week, from the schedule) ───────── */
export type Session = { id: string; day: number; title: string; courseId: string; tutor: string; time: string; durationMin: number; live?: boolean; cancelled?: string };
export const sessions: Session[] = Object.entries(scheduleByDay).flatMap(([d, list]) =>
  list.map((c) => ({ id: c.id, day: Number(d), title: c.title, courseId: c.courseId, tutor: c.tutor, time: to24(c.time), durationMin: parseInt(c.duration), live: c.live })),
);
export const getSession = (id: string) => sessions.find((s) => s.id === id);
export const JOIN_EARLY_MS = 10 * 60 * 1000;

/* A class moved by the tutor, shown on Home and in the schedule */
export const cancelledNotice = { title: "Probability puzzles", course: "quant-aptitude", from: "Fri, 8:00 PM", to: "Sat, 6:00 PM", reason: "Tutor is travelling" };

/* ───────── recordings ───────── */
export type Recording = {
  id: string;
  courseId: string;
  n: number;
  title: string;
  module: string;
  secs: number;
  watched: number; // 0..1
  daysAgo: number;
  processing?: boolean;
};
export const recordingSecs = (n: number) => 45 * 60 + ((n * 577) % 1800);

export const recordings: Recording[] = courses.flatMap((c) => {
  let n = 0;
  return c.modules.flatMap((m) =>
    m.lessons.map((title) => ({ title, module: m.title, n: ++n })).filter((l) => l.n <= c.lessonsDone),
  ).map((l) => {
    const fromEnd = c.lessonsDone - l.n; // 0 = latest
    return {
      id: `${c.id}-${l.n}`,
      courseId: c.id,
      n: l.n,
      title: l.title,
      module: l.module,
      secs: recordingSecs(l.n),
      watched: fromEnd === 0 ? 0 : fromEnd === 1 ? 0.42 : fromEnd === 2 ? 0.8 : 1,
      daysAgo: fromEnd * 2 + 1,
      processing: c.id === "quant-aptitude" && fromEnd === 0,
    };
  });
});
export const getRecording = (id: string) => recordings.find((r) => r.id === id);
export function chapters(r: Recording) {
  return [
    { at: 0, title: "Warm-up and recap" },
    { at: Math.round(r.secs * 0.12), title: `The core idea: ${r.title.toLowerCase()}` },
    { at: Math.round(r.secs * 0.4), title: "Worked examples" },
    { at: Math.round(r.secs * 0.72), title: "Common mistakes" },
    { at: Math.round(r.secs * 0.86), title: "Practice and Q&A" },
  ];
}

/* ───────── materials ───────── */
export type Material = { id: string; courseId: string; session: string; name: string; kind: "pdf" | "link" | "slides" | "code"; size?: string; download: boolean; isNew?: boolean; url?: string };
export const materials: Material[] = [
  { id: "m1", courseId: "dsa-mastery", session: "Lowest common ancestor", name: "LCA notes and dry runs", kind: "pdf", size: "1.2 MB", download: true, isNew: true },
  { id: "m2", courseId: "dsa-mastery", session: "Lowest common ancestor", name: "Practice list (12 problems)", kind: "link", url: "https://example.com/practice", download: false, isNew: true },
  { id: "m3", courseId: "dsa-mastery", session: "BST basics", name: "BST cheat sheet", kind: "pdf", size: "640 KB", download: true },
  { id: "m4", courseId: "dsa-mastery", session: "Traversals", name: "Traversal templates", kind: "code", size: "8 KB", download: true },
  { id: "m5", courseId: "quant-aptitude", session: "Time & work", name: "Shortcut formulas", kind: "pdf", size: "980 KB", download: false, isNew: true },
  { id: "m6", courseId: "quant-aptitude", session: "Percentages", name: "Class slides", kind: "slides", size: "3.4 MB", download: true },
  { id: "m7", courseId: "system-design", session: "Back-of-envelope maths", name: "Numbers every engineer should know", kind: "pdf", size: "420 KB", download: true },
  { id: "m8", courseId: "system-design", session: "Scaling up vs out", name: "Whiteboard from class", kind: "slides", size: "5.1 MB", download: false },
  { id: "m9", courseId: "hr-interviews", session: "The STAR method", name: "STAR story template", kind: "pdf", size: "210 KB", download: true },
  { id: "m10", courseId: "hr-interviews", session: "Conflict stories", name: "Sample answers (read only)", kind: "link", url: "https://example.com/answers", download: false },
];

/* ───────── assignments ───────── */
export type AssignmentStatus = "pending" | "submitted" | "graded" | "late";
export type Assignment = {
  id: string;
  courseId: string;
  title: string;
  dueDay: number;
  dueTime: string;
  maxMarks: number;
  status: AssignmentStatus;
  instructions: string[];
  attachments: string[];
  latePolicy: string;
  lateAllowed: boolean;
  marks?: number;
  feedback?: string;
  rubric?: { item: string; got: number; of: number }[];
  resubmit?: boolean;
  submitted?: { text: string; files: string[]; link?: string; at: string };
};
export const assignments: Assignment[] = [
  {
    id: "a1",
    courseId: "system-design",
    title: "Design a URL shortener on one page",
    dueDay: 0,
    dueTime: "23:59",
    maxMarks: 20,
    status: "pending",
    instructions: ["Draw the main boxes: API, app servers, database and cache.", "Estimate reads and writes per second for 10 million links a month.", "Explain how you would make the short codes unique.", "One page is enough. A photo of a hand drawing is fine."],
    attachments: ["Brief.pdf"],
    latePolicy: "Late work is accepted for 2 days with 20% off.",
    lateAllowed: true,
  },
  {
    id: "a2",
    courseId: "dsa-mastery",
    title: "Sliding window problem set",
    dueDay: 2,
    dueTime: "21:00",
    maxMarks: 20,
    status: "pending",
    instructions: ["Solve the 5 problems in the attached sheet.", "Write the time and space complexity under each one.", "Paste your code or upload a zip of your files."],
    attachments: ["Problem sheet.pdf", "Starter code.zip"],
    latePolicy: "Submissions lock at the deadline.",
    lateAllowed: false,
  },
  {
    id: "a3",
    courseId: "quant-aptitude",
    title: "Percentages worksheet",
    dueDay: -1,
    dueTime: "21:00",
    maxMarks: 10,
    status: "submitted",
    instructions: ["Attempt all 15 questions.", "Show the shortcut you used, not the full working."],
    attachments: ["Worksheet.pdf"],
    latePolicy: "Submissions lock at the deadline.",
    lateAllowed: false,
    submitted: { text: "Answers in the attached sheet. Q7 I used the successive change shortcut.", files: ["aarav-percentages.pdf"], at: "Yesterday, 8:12 PM" },
  },
  {
    id: "a4",
    courseId: "dsa-mastery",
    title: "Linked list reversal in k-groups",
    dueDay: -6,
    dueTime: "21:00",
    maxMarks: 20,
    status: "graded",
    marks: 17,
    feedback: "Clean pointer handling and a good dry run. You missed the case where the last group is shorter than k. Fix that and resubmit for full marks.",
    rubric: [
      { item: "Correctness", got: 7, of: 8 },
      { item: "Edge cases", got: 3, of: 5 },
      { item: "Code clarity", got: 4, of: 4 },
      { item: "Complexity explained", got: 3, of: 3 },
    ],
    resubmit: true,
    instructions: ["Reverse the list in groups of k.", "Do it in O(1) extra space."],
    attachments: ["Question.pdf"],
    latePolicy: "Submissions lock at the deadline.",
    lateAllowed: false,
    submitted: { text: "Iterative solution with a dummy head.", files: ["reverse-k.cpp"], at: "6 days ago" },
  },
  {
    id: "a5",
    courseId: "hr-interviews",
    title: "Record your 'Tell me about yourself'",
    dueDay: -1,
    dueTime: "23:59",
    maxMarks: 10,
    status: "late",
    instructions: ["Record a 90-second answer on your phone.", "Upload the video or share a private link."],
    attachments: [],
    latePolicy: "Late work is accepted for 3 days and marked Late.",
    lateAllowed: true,
  },
  {
    id: "a6",
    courseId: "quant-aptitude",
    title: "Ratios drill",
    dueDay: -9,
    dueTime: "21:00",
    maxMarks: 10,
    status: "graded",
    marks: 9,
    feedback: "Fast and accurate. Watch the units in Q4.",
    rubric: [
      { item: "Accuracy", got: 6, of: 6 },
      { item: "Method", got: 3, of: 4 },
    ],
    instructions: ["20 quick ratio questions, 15 minutes."],
    attachments: ["Drill.pdf"],
    latePolicy: "Submissions lock at the deadline.",
    lateAllowed: false,
    submitted: { text: "Done.", files: ["ratios.jpg"], at: "9 days ago" },
  },
];
export const getAssignment = (id: string) => assignments.find((a) => a.id === id);

/* ───────── tests ───────── */
export type Question =
  | { id: string; kind: "single"; text: string; options: string[]; answer: number; marks: number; topic: string; explain: string }
  | { id: string; kind: "multi"; text: string; options: string[]; answer: number[]; marks: number; topic: string; explain: string }
  | { id: string; kind: "numeric"; text: string; answer: number; marks: number; topic: string; explain: string };

export const QUANT: Question[] = [
  { id: "q1", kind: "single", topic: "Percentages", text: "A price rises by 20% and then falls by 20%. What is the net change?", options: ["No change", "4% fall", "4% rise", "2% fall"], answer: 1, marks: 2, explain: "Successive change: 20 − 20 − (20×20)/100 = −4%." },
  { id: "q2", kind: "numeric", topic: "Speed maths", text: "What is 35²?", answer: 1225, marks: 2, explain: "Numbers ending in 5: 3×4 = 12, then append 25 → 1225." },
  { id: "q3", kind: "single", topic: "Ratios", text: "If A:B = 2:3 and B:C = 4:5, what is A:C?", options: ["8:15", "2:5", "6:5", "4:9"], answer: 0, marks: 2, explain: "A:B:C = 8:12:15, so A:C = 8:15." },
  { id: "q4", kind: "multi", topic: "Speed maths", text: "Which of these are perfect squares? Pick all that apply.", options: ["144", "196", "250", "289"], answer: [0, 1, 3], marks: 2, explain: "144 = 12², 196 = 14², 289 = 17². 250 is not a square." },
  { id: "q5", kind: "single", topic: "Time & work", text: "A finishes a job in 10 days, B in 15 days. Together they take:", options: ["5 days", "6 days", "8 days", "12.5 days"], answer: 1, marks: 2, explain: "1/10 + 1/15 = 1/6, so 6 days." },
  { id: "q6", kind: "numeric", topic: "Percentages", text: "What is 12.5% of 640?", answer: 80, marks: 2, explain: "12.5% = 1/8, and 640/8 = 80." },
  { id: "q7", kind: "single", topic: "Ratios", text: "Divide ₹900 in the ratio 4:5. The bigger share is:", options: ["₹400", "₹450", "₹500", "₹540"], answer: 2, marks: 2, explain: "900 × 5/9 = 500." },
  { id: "q8", kind: "multi", topic: "Time & work", text: "Pipe A fills a tank in 6 h, pipe B empties it in 12 h. Which are true?", options: ["Together they fill it in 12 h", "Together they fill it in 4 h", "B alone empties a full tank in 12 h", "A is twice as fast as B"], answer: [0, 2, 3], marks: 2, explain: "1/6 − 1/12 = 1/12, so 12 h. A's rate 1/6 is twice B's 1/12." },
];
export const DSA: Question[] = [
  { id: "d1", kind: "single", topic: "Trees", text: "Inorder traversal of a BST gives the keys in:", options: ["Random order", "Sorted order", "Reverse level order", "Pre-order"], answer: 1, marks: 2, explain: "Left, root, right visits a BST in ascending order." },
  { id: "d2", kind: "numeric", topic: "Trees", text: "How many nodes are in a perfect binary tree of height 3 (root at height 0)?", answer: 15, marks: 2, explain: "2^(h+1) − 1 = 15." },
  { id: "d3", kind: "multi", topic: "Trees", text: "Which traversals can be done with a queue or stack only (no recursion)?", options: ["Level order", "Inorder", "Preorder", "None of them"], answer: [0, 1, 2], marks: 2, explain: "All of them can be written iteratively." },
  { id: "d4", kind: "single", topic: "Hashing", text: "Average time to look up a key in a hash map is:", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 0, marks: 2, explain: "Constant on average; O(n) only in the worst case." },
  { id: "d5", kind: "single", topic: "Two pointers", text: "Two pointers on a sorted array to find a pair with sum k runs in:", options: ["O(n²)", "O(n log n)", "O(n)", "O(1)"], answer: 2, marks: 2, explain: "Each pointer moves at most n times." },
  { id: "d6", kind: "numeric", topic: "Trees", text: "Height of a balanced BST with 1023 nodes (root at height 0)?", answer: 9, marks: 2, explain: "1023 = 2^10 − 1, so height 9." },
];

export type TestItem = {
  id: string;
  courseId: string;
  title: string;
  durationMin: number;
  opensDay: number;
  opensAt: string;
  closesDay: number;
  closesAt: string;
  attempts: number;
  attemptsUsed: number;
  negative: number; // marks lost per wrong answer
  questions: Question[];
  showAnswers: boolean;
  retake: boolean;
};
export const tests: TestItem[] = [
  { id: "t1", courseId: "quant-aptitude", title: "Speed maths and ratios sprint", durationMin: 15, opensDay: -1, opensAt: "09:00", closesDay: 2, closesAt: "23:59", attempts: 2, attemptsUsed: 0, negative: 0.5, questions: QUANT, showAnswers: true, retake: true },
  { id: "t2", courseId: "dsa-mastery", title: "Trees mid-module check", durationMin: 12, opensDay: 0, opensAt: "00:00", closesDay: 1, closesAt: "23:59", attempts: 1, attemptsUsed: 0, negative: 0, questions: DSA, showAnswers: true, retake: false },
  { id: "t3", courseId: "system-design", title: "Building blocks quiz", durationMin: 20, opensDay: 3, opensAt: "18:00", closesDay: 4, closesAt: "23:59", attempts: 1, attemptsUsed: 0, negative: 0, questions: DSA.slice(0, 4), showAnswers: false, retake: false },
  { id: "t4", courseId: "dsa-mastery", title: "Arrays and hashing quiz", durationMin: 10, opensDay: -12, opensAt: "09:00", closesDay: -10, closesAt: "23:59", attempts: 2, attemptsUsed: 1, negative: 0, questions: DSA.slice(3, 6).concat(DSA.slice(0, 2)), showAnswers: true, retake: true },
  { id: "t5", courseId: "hr-interviews", title: "Behavioural basics", durationMin: 10, opensDay: -8, opensAt: "09:00", closesDay: -7, closesAt: "23:59", attempts: 1, attemptsUsed: 1, negative: 0, questions: QUANT.slice(0, 4), showAnswers: false, retake: false },
];
export const getTest = (id: string) => tests.find((t) => t.id === id);
export type TestState = "upcoming" | "live" | "finished";
export function testState(t: TestItem, now: number): TestState {
  if (now < at(now, t.opensDay, t.opensAt)) return "upcoming";
  if (now > at(now, t.closesDay, t.closesAt) || t.attemptsUsed >= t.attempts) return "finished";
  return "live";
}
export const totalMarks = (t: TestItem) => t.questions.reduce((s, q) => s + q.marks, 0);

/* Saved answers for past attempts (mock): t4 and t5 */
export type Answers = Record<string, number | number[] | string | undefined>;
export const PAST_ANSWERS: Record<string, { answers: Answers; secs: number }> = {
  t4: { answers: { d4: 0, d5: 2, d6: "10", d1: 1, d2: "15" }, secs: 7 * 60 + 40 },
  t5: { answers: { q1: 1, q2: "1225", q3: 1, q4: [0, 1] }, secs: 6 * 60 + 5 },
};

export function isCorrect(q: Question, a: Answers[string]) {
  if (a === undefined || a === "") return null;
  if (q.kind === "single") return a === q.answer;
  if (q.kind === "numeric") return Number(a) === q.answer;
  const s = [...(a as number[])].sort();
  return s.length === q.answer.length && s.every((v, i) => v === q.answer[i]);
}
export function score(t: TestItem, answers: Answers) {
  let got = 0;
  let right = 0;
  let wrong = 0;
  const byTopic: Record<string, { got: number; of: number }> = {};
  for (const q of t.questions) {
    const ok = isCorrect(q, answers[q.id]);
    byTopic[q.topic] ??= { got: 0, of: 0 };
    byTopic[q.topic].of += q.marks;
    if (ok) {
      got += q.marks;
      right++;
      byTopic[q.topic].got += q.marks;
    } else if (ok === false) {
      got -= t.negative;
      wrong++;
    }
  }
  return { got: Math.max(0, got), right, wrong, skipped: t.questions.length - right - wrong, byTopic };
}

/* ───────── doubts ───────── */
export type Thread = {
  id: string;
  courseId: string;
  topic: string;
  question: string;
  status: "open" | "answered" | "resolved";
  askedAgo: string;
  replies: { from: "you" | "tutor"; name: string; text: string; ago: string }[];
};
export const threads: Thread[] = [
  {
    id: "th1",
    courseId: "dsa-mastery",
    topic: "Trees",
    question: "In LCA for a binary tree (not BST), why do we return the node itself when it matches p or q?",
    status: "answered",
    askedAgo: "2 hr ago",
    replies: [{ from: "tutor", name: "Neha Kapoor", text: "Because if one node is an ancestor of the other, the first match is already the answer. The other node is somewhere below it, so we never need to look further down.", ago: "1 hr ago" }],
  },
  { id: "th2", courseId: "system-design", topic: "Caching", question: "When should I pick write-through over write-back for a cache?", status: "open", askedAgo: "20 min ago", replies: [] },
  {
    id: "th3",
    courseId: "quant-aptitude",
    topic: "Time & work",
    question: "Is there a shortcut when 3 people work on alternate days?",
    status: "resolved",
    askedAgo: "3 days ago",
    replies: [
      { from: "tutor", name: "Rohit Mehra", text: "Yes. Take the LCM of their days as total work, then add one cycle at a time until you cross the total.", ago: "3 days ago" },
      { from: "you", name: "You", text: "Got it, thanks! Worked for the sheet.", ago: "2 days ago" },
    ],
  },
];
/** Unlimited for the demo; the real limit is 20 a day. */
export const AI_DAILY_LIMIT: number = Infinity;

/* ───────── certificates ───────── */
export type Cert =
  | { id: string; courseId: string; earned: true; issued: string; certId: string }
  | { id: string; courseId: string; earned: false; needs: { label: string; done: number; of: number }[] };
export const certificates: Cert[] = [
  { id: "ce1", courseId: "resume-clinic", earned: true, issued: "2026-11-28", certId: "CERT-2026-0211" },
  { id: "ce2", courseId: "dsa-mastery", earned: false, needs: [{ label: "Attendance (75% needed)", done: 68, of: 75 }, { label: "Assignments submitted", done: 4, of: 6 }] },
  { id: "ce3", courseId: "hr-interviews", earned: false, needs: [{ label: "Attendance (75% needed)", done: 80, of: 75 }, { label: "Mock HR round", done: 0, of: 1 }] },
  { id: "ce4", courseId: "quant-aptitude", earned: false, needs: [{ label: "Attendance (75% needed)", done: 72, of: 75 }, { label: "Full-length mock", done: 0, of: 1 }] },
];

/* ───────── payments ───────── */
export type Payment = { id: string; courseId: string; amountPaise: number; daysAgo: number; method: string; status: "paid" | "refunded" | "failed" | "refund_requested"; invoice?: string };
export const REFUND_WINDOW_DAYS = 7;
export const payments: Payment[] = [
  { id: "pay_8KQ2", courseId: "system-design", amountPaise: 539910, daysAgo: 3, method: "UPI", status: "paid", invoice: "INV-2026-1184" },
  { id: "pay_7XC1", courseId: "core-cs", amountPaise: 349900, daysAgo: 1, method: "Card", status: "paid", invoice: "INV-2026-1201" },
  { id: "pay_7XB9", courseId: "core-cs", amountPaise: 349900, daysAgo: 1, method: "Netbanking", status: "failed" },
  { id: "pay_5LM3", courseId: "dsa-mastery", amountPaise: 499900, daysAgo: 41, method: "UPI", status: "paid", invoice: "INV-2026-0920" },
  { id: "pay_5LK7", courseId: "quant-aptitude", amountPaise: 179910, daysAgo: 38, method: "Wallet", status: "paid", invoice: "INV-2026-0941" },
  { id: "pay_4HH2", courseId: "hr-interviews", amountPaise: 99900, daysAgo: 35, method: "UPI", status: "paid", invoice: "INV-2026-0957" },
  { id: "pay_3RT8", courseId: "resume-clinic", amountPaise: 149900, daysAgo: 70, method: "Card", status: "paid", invoice: "INV-2026-0710" },
  { id: "pay_2QW1", courseId: "resume-clinic", amountPaise: 149900, daysAgo: 72, method: "Card", status: "refunded", invoice: "INV-2026-0702" },
];
export const REFUND_REASONS = ["Class timing does not suit me", "Course is not what I expected", "Bought the wrong batch", "Technical problems", "Something else"];

/* ───────── notifications ───────── */
export type Notice = { id: string; kind: "classes" | "payments" | "grades" | "announcements"; title: string; body: string; ago: string; read: boolean; href: string };
export const notifications: Notice[] = [
  { id: "n1", kind: "classes", title: "Class starts in 10 minutes", body: "Dynamic programming: knapsack with Neha Kapoor", ago: "Just now", read: false, href: "/dashboard/live/c1" },
  { id: "n2", kind: "grades", title: "Grade published: 17/20", body: "Linked list reversal in k-groups", ago: "1 hr ago", read: false, href: "/dashboard/assignments/a4" },
  { id: "n3", kind: "announcements", title: "Friday class moved to Saturday", body: "Probability puzzles is now Sat, 6:00 PM", ago: "3 hr ago", read: false, href: "/dashboard/schedule" },
  { id: "n4", kind: "payments", title: "Payment received", body: "₹3,499 for Core CS: OS, DBMS & networks", ago: "Yesterday", read: true, href: "/dashboard/payments" },
  { id: "n5", kind: "classes", title: "Recording ready", body: "BST basics is ready to watch", ago: "Yesterday", read: true, href: "/dashboard/recordings/dsa-mastery-18" },
  { id: "n6", kind: "grades", title: "Assignment due tonight", body: "Design a URL shortener on one page", ago: "Yesterday", read: true, href: "/dashboard/assignments/a1" },
  { id: "n7", kind: "announcements", title: "New: AI mock interviews", body: "Practise HR and technical rounds any time", ago: "2 days ago", read: true, href: "/dashboard/interview" },
  { id: "n8", kind: "payments", title: "Refund processed", body: "₹1,499 returned to your card", ago: "Last month", read: true, href: "/dashboard/payments" },
];

/* ───────── announcements ───────── */
export const announcements = [
  { id: "an1", from: "Neha Kapoor", seed: 0, course: "dsa-mastery", text: "Bring your trees doubts to Friday's class. We will do 3 LCA variations live.", ago: "2 hr ago" },
  { id: "an2", from: "Team", seed: -1, course: "", text: "Mock interview week starts on the 20th. Slots open on Monday.", ago: "Yesterday" },
  { id: "an3", from: "Rohit Mehra", seed: 0, course: "quant-aptitude", text: "Friday's class moves to Saturday 6 PM. Recording will be up the same night.", ago: "3 hr ago" },
];

/* ───────── leaderboard (P2, opt-in) ───────── */
export const leaderboard = [
  { name: "Ishita P.", pts: 2480, girl: true, seed: 5 },
  { name: "Rahul T.", pts: 2410, girl: false, seed: 1 },
  { name: "Aarav V.", pts: 2290, girl: false, seed: 4, me: true },
  { name: "Meera J.", pts: 2210, girl: true, seed: 4 },
  { name: "Kabir S.", pts: 2105, girl: false, seed: 2 },
  { name: "Ananya R.", pts: 1990, girl: true, seed: 1 },
  { name: "Dev M.", pts: 1920, girl: false, seed: 3 },
  { name: "Sara K.", pts: 1875, girl: true, seed: 2 },
  { name: "Om P.", pts: 1810, girl: false, seed: 0 },
  { name: "Riya G.", pts: 1760, girl: true, seed: 0 },
];

/* ───────── support and referral ───────── */
export type Ticket = { id: string; category: string; subject: string; status: "open" | "waiting" | "closed"; ago: string; messages: { from: "you" | "support"; text: string; ago: string }[] };
export const tickets: Ticket[] = [
  {
    id: "TCK-2041",
    category: "Classes",
    subject: "Audio cut out in Tuesday's class",
    status: "waiting",
    ago: "Yesterday",
    messages: [
      { from: "you", text: "Audio dropped for about 5 minutes at 7:40 PM.", ago: "Yesterday" },
      { from: "support", text: "Sorry about that. The recording has full audio. Could you tell us your browser so we can check?", ago: "Yesterday" },
    ],
  },
  { id: "TCK-1987", category: "Payments", subject: "Invoice needs my college name", status: "closed", ago: "2 weeks ago", messages: [{ from: "you", text: "Can you add my college name to the invoice?", ago: "2 weeks ago" }, { from: "support", text: "Done. You can download the updated invoice from Payments.", ago: "2 weeks ago" }] },
];
export const TICKET_CATEGORIES = ["Classes", "Payments", "Recordings", "Certificates", "Account", "Something else"];
export const referral = { code: "AARAV500", friends: [{ name: "Kabir S.", seed: BOY(2), status: "Enrolled", reward: 50000 }, { name: "Riya G.", seed: GIRL(1), status: "Enrolled", reward: 50000 }, { name: "Om P.", seed: BOY(3), status: "Signed up", reward: 0 }] };

/* Students can only see courses they are enrolled in and paid for (the API enforces this) */
export const isEnrolled = (courseId: string) => courses.some((c: Course) => c.id === courseId);

/* ───────── progress ───────── */
export const attendanceByCourse: Record<string, number> = { "dsa-mastery": 68, "quant-aptitude": 72, "hr-interviews": 80, "system-design": 91, "core-cs": 0, "resume-clinic": 100 };
export const streak = { days: 21, best: 26, week: [true, true, true, true, true, false, true] };
export const badges = [
  { id: "b1", label: "First class", note: "Joined your first live class", earned: true },
  { id: "b2", label: "7-day streak", note: "Learned 7 days in a row", earned: true },
  { id: "b3", label: "Sharp shooter", note: "Scored 90%+ in a test", earned: true },
  { id: "b4", label: "Early bird", note: "Submitted 5 assignments early", earned: false },
  { id: "b5", label: "30-day streak", note: "Learn 30 days in a row", earned: false },
  { id: "b6", label: "Course finisher", note: "Completed a full course", earned: true },
];

/* Student course id → public catalog page, for "buy again" and "retry payment" links */
export const CATALOG_SLUG: Record<string, string> = {
  "dsa-mastery": "dsa-placement-sprint",
  "quant-aptitude": "quant-and-reasoning",
  "system-design": "system-design-for-freshers",
  "hr-interviews": "hr-and-behavioral-lab",
  "core-cs": "core-cs-crash-course",
  "resume-clinic": "resume-that-gets-shortlisted",
};
