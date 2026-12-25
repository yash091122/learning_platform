/* Public catalog mock data. Replaced by /api/v1 calls in the catalog phase.
   Money is in paise, batch times are IST "HH:mm", dates are ISO date strings. */

import type { Tone } from "./data";
import { BOY, GIRL } from "./avatars";

export type Category = "DSA" | "Aptitude" | "Core CS" | "System Design" | "HR & Behavioral" | "Resume" | "Company-specific";
export const CATEGORIES: Category[] = ["DSA", "Aptitude", "Core CS", "System Design", "HR & Behavioral", "Resume", "Company-specific"];

export type Level = "Beginner" | "Intermediate" | "Advanced";
export type Language = "English" | "Hinglish" | "Hindi";

export type Tutor = {
  slug: string;
  name: string;
  headline: string;
  background: string[]; // generic descriptors, never brand names without permission
  years: number;
  rating: number;
  students: number;
  subjects: Category[];
  skills: string[];
  languages: Language[];
  bio: string;
  avatarSeed: number;
  approved: boolean;
};

export type Batch = {
  id: string;
  days: number[]; // 0 = Sun
  time: string; // IST
  start: string;
  weeks: number;
  seatsTotal: number;
  seatsLeft: number;
  pricePaise: number;
};

export type Review = { name: string; college: string; rating: number; text: string; reply?: string; seed: number };

export type Course = {
  slug: string;
  title: string;
  short: string;
  category: Category;
  level: Level;
  language: Language;
  tutor: string; // tutor slug
  rating: number;
  reviewCount: number;
  students: number;
  pricePaise: number;
  mrpPaise: number;
  tone: Tone;
  icon: "code" | "brain" | "server" | "chat" | "file" | "target";
  status: "active" | "archived";
  learn: string[];
  forWho: string[];
  prereqs: string[];
  outcomes: string[];
  syllabus: { title: string; lectures: { title: string; mins: number }[] }[];
  batches: Batch[];
  reviews: Review[];
};

export const TUTORS: Tutor[] = [
  {
    slug: "neha-kapoor",
    name: "Neha Kapoor",
    headline: "Makes DP feel like common sense",
    background: ["SDE-2 at a payments startup", "Ex-intern, cloud platform team"],
    years: 7,
    rating: 4.9,
    students: 3120,
    subjects: ["DSA", "Company-specific"],
    skills: ["Dynamic programming", "Graphs", "Mock interviews", "C++", "Java"],
    languages: ["English", "Hinglish"],
    bio: "I failed my first two coding rounds. Since then I have spent seven years working out why, and the answer is rarely 'more LeetCode'. My classes are slow at the start and fast at the end. Bring a notebook.",
    avatarSeed: GIRL(0),
    approved: true,
  },
  {
    slug: "rohit-mehra",
    name: "Rohit Mehra",
    headline: "Shortcuts you will actually remember",
    background: ["Quant trainer for 9 years", "CAT 99.6 percentile"],
    years: 9,
    rating: 4.8,
    students: 5400,
    subjects: ["Aptitude"],
    skills: ["Quant", "Logical reasoning", "Data interpretation", "Speed maths"],
    languages: ["Hinglish", "Hindi", "English"],
    bio: "Aptitude rounds are a speed game, not an IQ test. I teach patterns, then make you solve the same pattern twelve different ways until it is boring.",
    avatarSeed: BOY(0),
    approved: true,
  },
  {
    slug: "arjun-rao",
    name: "Arjun Rao",
    headline: "System design without the buzzwords",
    background: ["Staff engineer, e-commerce", "Interviewer for 300+ loops"],
    years: 11,
    rating: 4.9,
    students: 1880,
    subjects: ["System Design", "Core CS"],
    skills: ["Distributed systems", "Databases", "Caching", "OS & networks"],
    languages: ["English"],
    bio: "Freshers are not expected to design a global system. They are expected to think out loud and make sensible trade-offs. That is a skill, and it can be taught.",
    avatarSeed: BOY(1),
    approved: true,
  },
  {
    slug: "priya-shah",
    name: "Priya Shah",
    headline: "Helps you tell your story in 90 seconds",
    background: ["Campus hiring lead, 6 years", "Certified career coach"],
    years: 8,
    rating: 4.8,
    students: 2650,
    subjects: ["HR & Behavioral", "Resume"],
    skills: ["Behavioral interviews", "Resume reviews", "Group discussions", "Salary talks"],
    languages: ["English", "Hindi"],
    bio: "I have sat on the other side of 2,000 HR rounds. Most candidates are qualified. The ones who get the offer simply sound like themselves.",
    avatarSeed: GIRL(3),
    approved: true,
  },
  {
    slug: "karan-iyer",
    name: "Karan Iyer",
    headline: "OS, DBMS and CN, finally connected",
    background: ["Backend engineer, logistics", "GATE AIR under 300"],
    years: 6,
    rating: 4.7,
    students: 1430,
    subjects: ["Core CS"],
    skills: ["Operating systems", "DBMS & SQL", "Computer networks", "OOP"],
    languages: ["English", "Hinglish"],
    bio: "Core CS questions are where good candidates lose easy marks. I teach the ten ideas that answer eighty percent of them.",
    avatarSeed: BOY(2),
    approved: true,
  },
  {
    slug: "sana-qureshi",
    name: "Sana Qureshi",
    headline: "Mock interviews that feel like the real thing",
    background: ["SDE-2 at a SaaS company", "Ran 500+ mock interviews"],
    years: 5,
    rating: 4.9,
    students: 990,
    subjects: ["Company-specific", "DSA"],
    skills: ["Mock interviews", "Problem solving", "Python", "Communication"],
    languages: ["English", "Hindi"],
    bio: "I will interrupt you, ask why, and change the constraints halfway. Then I will tell you exactly what to fix before the real day.",
    avatarSeed: GIRL(2),
    approved: true,
  },
];

/* ───────── course builder keeps entries short ───────── */
const REVIEW_POOL: Review[] = [
  { name: "Ananya R.", college: "Final year, CSE", rating: 5, text: "The weekly rhythm kept me honest. I stopped skipping problems I did not like.", seed: GIRL(1), reply: "So glad, Ananya. Keep the streak going!" },
  { name: "Vikram S.", college: "Pre-final year, ECE", rating: 5, text: "Recordings were up the same night, which saved me during exam week.", seed: BOY(3) },
  { name: "Meera J.", college: "Final year, IT", rating: 4, text: "Pace is quick in the second half. Doubt sessions helped me catch up.", seed: GIRL(4), reply: "Thanks Meera, we added an extra doubt slot because of feedback like this." },
  { name: "Rahul T.", college: "MCA, 2nd year", rating: 5, text: "Explained things the way a senior would, not like a textbook.", seed: BOY(1) },
  { name: "Ishita P.", college: "Final year, CSE", rating: 5, text: "Mock round at the end was scarily close to my actual interview.", seed: GIRL(5) },
];

const IST = "19:00";
let batchSeq = 0;
function batches(price: number, specs: { days: number[]; time?: string; start: string; seats: [number, number]; weeks?: number }[]): Batch[] {
  return specs.map((b) => ({
    id: `b${++batchSeq}`,
    days: b.days,
    time: b.time ?? IST,
    start: b.start,
    weeks: b.weeks ?? 8,
    seatsTotal: b.seats[0],
    seatsLeft: b.seats[1],
    pricePaise: price,
  }));
}

function syllabus(modules: [string, string[]][]) {
  return modules.map(([title, lectures], i) => ({
    title,
    lectures: lectures.map((l, j) => ({ title: l, mins: 45 + ((i * 7 + j * 11) % 4) * 15 })),
  }));
}

type Base = Omit<Course, "reviews" | "status" | "forWho" | "prereqs"> & Partial<Pick<Course, "status" | "forWho" | "prereqs">>;
function course(c: Base, reviewOffset = 0): Course {
  return {
    status: "active",
    forWho: ["Students in pre-final or final year", "Freshers preparing for off-campus drives", "Anyone who wants a structured weekly plan"],
    prereqs: ["Comfort with one programming language", "A laptop and steady internet"],
    reviews: [0, 1, 2].map((k) => REVIEW_POOL[(k + reviewOffset) % REVIEW_POOL.length]),
    ...c,
  };
}

export const COURSES: Course[] = [
  course({
    slug: "dsa-placement-sprint",
    title: "DSA placement sprint",
    short: "Arrays to DP in eight weeks, with two mock rounds.",
    category: "DSA",
    level: "Intermediate",
    language: "Hinglish",
    tutor: "neha-kapoor",
    rating: 4.9,
    reviewCount: 412,
    students: 2140,
    pricePaise: 499900,
    mrpPaise: 799900,
    tone: "dark",
    icon: "code",
    learn: ["Spot the pattern behind 150+ common problems", "Write clean code under a timer", "Explain your approach out loud", "Handle follow-up questions calmly"],
    outcomes: ["Solve most medium problems in 25 minutes", "A personal mistakes notebook", "Two recorded mock interviews with feedback"],
    syllabus: syllabus([
      ["Arrays, strings and hashing", ["Two pointers", "Sliding window", "Prefix sums", "Hash map patterns"]],
      ["Recursion and backtracking", ["Thinking recursively", "Subsets and permutations", "Pruning"]],
      ["Trees and graphs", ["Traversals", "BFS & DFS patterns", "Shortest paths", "Topological sort"]],
      ["Dynamic programming", ["From recursion to DP", "Knapsack family", "DP on strings", "DP on grids"]],
      ["Interview practice", ["Mock round 1", "Review and fixes", "Mock round 2"]],
    ]),
    batches: batches(499900, [
      { days: [1, 3, 5], start: "2027-01-04", seats: [60, 9] },
      { days: [2, 4, 6], time: "20:30", start: "2027-01-12", seats: [60, 31] },
    ]),
  }),
  course(
    {
      slug: "quant-and-reasoning",
      title: "Quant & reasoning in 30 days",
      short: "Aptitude shortcuts for every service-company test.",
      category: "Aptitude",
      level: "Beginner",
      language: "Hinglish",
      tutor: "rohit-mehra",
      rating: 4.8,
      reviewCount: 630,
      students: 4020,
      pricePaise: 299900,
      mrpPaise: 449900,
      tone: "violet",
      icon: "brain",
      learn: ["Speed maths tricks", "Percentages, ratios and profit-loss", "Puzzles and seating arrangement", "Data interpretation"],
      outcomes: ["Finish a 60-question test in time", "Sectional mocks every week"],
      prereqs: ["Class 10 maths", "That is it"],
      syllabus: syllabus([
        ["Number sense", ["Speed maths", "Divisibility", "HCF and LCM"]],
        ["Arithmetic", ["Percentages", "Profit and loss", "Time and work", "Time, speed, distance"]],
        ["Reasoning", ["Seating arrangement", "Blood relations", "Syllogisms", "Puzzles"]],
        ["Mocks", ["Sectional mock", "Full mock", "Review"]],
      ]),
      batches: batches(299900, [
        { days: [1, 2, 3, 4, 5], time: "21:00", start: "2027-01-05", seats: [80, 22], weeks: 4 },
        { days: [6, 0], time: "11:00", start: "2027-01-09", seats: [80, 0], weeks: 5 },
      ]),
    },
    1,
  ),
  course(
    {
      slug: "system-design-for-freshers",
      title: "System design for freshers",
      short: "Think like a senior engineer, explained simply.",
      category: "System Design",
      level: "Intermediate",
      language: "English",
      tutor: "arjun-rao",
      rating: 4.9,
      reviewCount: 188,
      students: 960,
      pricePaise: 599900,
      mrpPaise: 899900,
      tone: "peach",
      icon: "server",
      learn: ["Requirements to rough design in 10 minutes", "Databases, caches and queues", "Trade-offs you can defend", "Drawing clear diagrams"],
      outcomes: ["Six designs you can explain end to end", "A one-page cheat sheet you made yourself"],
      syllabus: syllabus([
        ["Foundations", ["How the web works", "Scaling basics", "Latency numbers"]],
        ["Building blocks", ["SQL vs NoSQL", "Caching", "Queues", "Load balancers"]],
        ["Case studies", ["URL shortener", "Chat app", "News feed", "Rate limiter"]],
      ]),
      batches: batches(599900, [{ days: [2, 4], time: "18:30", start: "2027-01-07", seats: [40, 6], weeks: 6 }]),
    },
    2,
  ),
  course(
    {
      slug: "hr-and-behavioral-lab",
      title: "HR & behavioural interview lab",
      short: "Answer 'tell me about yourself' like you mean it.",
      category: "HR & Behavioral",
      level: "Beginner",
      language: "English",
      tutor: "priya-shah",
      rating: 4.8,
      reviewCount: 240,
      students: 1310,
      pricePaise: 199900,
      mrpPaise: 299900,
      tone: "mint",
      icon: "chat",
      learn: ["A 90-second intro that sounds like you", "STAR stories from college life", "Group discussion basics", "Handling 'why should we hire you'"],
      outcomes: ["Five polished stories", "Two recorded mock HR rounds"],
      prereqs: ["None"],
      syllabus: syllabus([
        ["Your story", ["Intro that works", "Strengths and weaknesses"]],
        ["Stories", ["STAR method", "Conflict and failure", "Leadership without a title"]],
        ["Practice", ["Group discussion", "Mock HR round", "Offer and salary talk"]],
      ]),
      batches: batches(199900, [{ days: [4], time: "20:45", start: "2027-01-07", seats: [30, 12], weeks: 5 }]),
    },
    3,
  ),
  course(
    {
      slug: "core-cs-crash-course",
      title: "Core CS crash course",
      short: "OS, DBMS, CN and OOP: the questions that keep coming back.",
      category: "Core CS",
      level: "Intermediate",
      language: "Hinglish",
      tutor: "karan-iyer",
      rating: 4.7,
      reviewCount: 156,
      students: 870,
      pricePaise: 349900,
      mrpPaise: 549900,
      tone: "violet",
      icon: "server",
      learn: ["Processes, threads and scheduling", "Normalisation and SQL joins", "TCP/IP without tears", "OOP in interviews"],
      outcomes: ["A 40-page revision sheet", "Weekly quizzes"],
      syllabus: syllabus([
        ["Operating systems", ["Processes & threads", "Scheduling", "Deadlocks", "Memory"]],
        ["DBMS", ["ER to tables", "Normalisation", "SQL joins", "Transactions"]],
        ["Networks", ["OSI vs TCP/IP", "HTTP & DNS", "TCP vs UDP"]],
        ["OOP", ["Four pillars", "SOLID in plain words"]],
      ]),
      batches: batches(349900, [{ days: [1, 3], time: "21:00", start: "2027-01-11", seats: [60, 40] }]),
    },
    4,
  ),
  course(
    {
      slug: "resume-that-gets-shortlisted",
      title: "Resume that gets shortlisted",
      short: "One page, rewritten line by line, with live reviews.",
      category: "Resume",
      level: "Beginner",
      language: "English",
      tutor: "priya-shah",
      rating: 4.9,
      reviewCount: 320,
      students: 2200,
      pricePaise: 99900,
      mrpPaise: 149900,
      tone: "peach",
      icon: "file",
      learn: ["What recruiters read in 7 seconds", "Writing project bullets with numbers", "ATS-friendly formatting", "LinkedIn basics"],
      outcomes: ["A reviewed, ready-to-send resume"],
      prereqs: ["A draft resume (any state)"],
      syllabus: syllabus([
        ["The basics", ["Structure", "Picking projects"]],
        ["Writing", ["Bullets that show impact", "Skills section"]],
        ["Live reviews", ["Group review 1", "Group review 2"]],
      ]),
      batches: batches(99900, [{ days: [6], time: "11:00", start: "2027-01-09", seats: [50, 18], weeks: 2 }]),
    },
    0,
  ),
  course(
    {
      slug: "product-company-interview-prep",
      title: "Product-company interview prep",
      short: "Weekly mock loops modelled on real product-company rounds.",
      category: "Company-specific",
      level: "Advanced",
      language: "English",
      tutor: "sana-qureshi",
      rating: 4.9,
      reviewCount: 98,
      students: 410,
      pricePaise: 699900,
      mrpPaise: 999900,
      tone: "dark",
      icon: "target",
      learn: ["The structure of a typical product-company loop", "Harder DSA under pressure", "Debugging live", "Talking through trade-offs"],
      outcomes: ["Six full mock loops", "A written feedback report after each"],
      prereqs: ["Comfortable with medium DSA problems"],
      syllabus: syllabus([
        ["Warm-up", ["Loop structure", "Self-assessment"]],
        ["Mock loops", ["Loop 1", "Loop 2", "Loop 3", "Loop 4"]],
        ["Final", ["Loop 5", "Loop 6", "Debrief"]],
      ]),
      batches: batches(699900, [{ days: [0], time: "10:00", start: "2027-01-10", seats: [20, 3], weeks: 6 }]),
    },
    1,
  ),
  course(
    {
      slug: "dsa-from-zero",
      title: "DSA from zero",
      short: "Never coded seriously? Start here, slowly and properly.",
      category: "DSA",
      level: "Beginner",
      language: "Hindi",
      tutor: "neha-kapoor",
      rating: 4.8,
      reviewCount: 275,
      students: 1650,
      pricePaise: 349900,
      mrpPaise: 499900,
      tone: "violet",
      icon: "code",
      learn: ["Big-O without fear", "Arrays, strings, linked lists", "Stacks and queues", "Your first 60 problems"],
      outcomes: ["Confidence on easy problems", "A daily practice habit"],
      prereqs: ["Basic syntax in any language"],
      syllabus: syllabus([
        ["Getting started", ["Complexity", "Arrays", "Strings"]],
        ["Linear structures", ["Linked lists", "Stacks", "Queues"]],
        ["Searching & sorting", ["Binary search", "Sorting algorithms"]],
      ]),
      batches: batches(349900, [{ days: [1, 3, 5], time: "18:00", start: "2027-02-01", seats: [60, 52] }]),
    },
    2,
  ),
  course(
    {
      slug: "sql-for-interviews",
      title: "SQL for interviews",
      short: "Joins, window functions and the queries they always ask.",
      category: "Core CS",
      level: "Beginner",
      language: "English",
      tutor: "karan-iyer",
      rating: 4.7,
      reviewCount: 120,
      students: 760,
      pricePaise: 149900,
      mrpPaise: 249900,
      tone: "mint",
      icon: "server",
      learn: ["Joins you can draw", "Group by and having", "Window functions", "Writing queries under time"],
      outcomes: ["50 solved interview queries"],
      syllabus: syllabus([
        ["Basics", ["Select & filter", "Joins"]],
        ["Aggregation", ["Group by", "Having", "Subqueries"]],
        ["Advanced", ["Window functions", "Practice set"]],
      ]),
      batches: batches(149900, [{ days: [2], time: "21:00", start: "2027-01-19", seats: [60, 44], weeks: 3 }]),
    },
    3,
  ),
  course(
    {
      slug: "group-discussion-bootcamp",
      title: "Group discussion bootcamp",
      short: "Speak first, speak clearly, and still listen.",
      category: "HR & Behavioral",
      level: "Beginner",
      language: "Hinglish",
      tutor: "priya-shah",
      rating: 4.6,
      reviewCount: 88,
      students: 540,
      pricePaise: 99900,
      mrpPaise: 149900,
      tone: "peach",
      icon: "chat",
      learn: ["Opening a GD", "Bringing in data", "Disagreeing politely", "Summarising"],
      outcomes: ["Six live GD rounds"],
      prereqs: ["None"],
      syllabus: syllabus([
        ["Basics", ["What evaluators look for", "Openers"]],
        ["Live rounds", ["Round 1", "Round 2", "Round 3"]],
      ]),
      batches: batches(99900, [{ days: [6], time: "17:00", start: "2027-01-16", seats: [24, 10], weeks: 3 }]),
    },
    4,
  ),
  course(
    {
      slug: "advanced-dp-and-graphs",
      title: "Advanced DP & graphs",
      short: "For when medium problems feel easy and hard ones do not.",
      category: "DSA",
      level: "Advanced",
      language: "English",
      tutor: "sana-qureshi",
      rating: 4.9,
      reviewCount: 76,
      students: 330,
      pricePaise: 549900,
      mrpPaise: 799900,
      tone: "dark",
      icon: "code",
      learn: ["Bitmask and digit DP", "Shortest paths with a twist", "Union-find tricks", "Segment trees, gently"],
      outcomes: ["30 hard problems, explained", "One mock round"],
      prereqs: ["Finished a DSA course or equivalent"],
      syllabus: syllabus([
        ["DP deep dive", ["Bitmask DP", "Digit DP", "DP optimisation"]],
        ["Graphs", ["Dijkstra variants", "Union-find", "Bridges & articulation points"]],
        ["Ranges", ["Segment trees", "Fenwick trees"]],
      ]),
      batches: batches(549900, [{ days: [2, 5], time: "21:00", start: "2027-01-26", seats: [40, 0] }]),
    },
    0,
  ),
  course(
    {
      slug: "data-interpretation-drills",
      title: "Data interpretation drills",
      short: "Charts, tables and caselets at test speed.",
      category: "Aptitude",
      level: "Intermediate",
      language: "Hindi",
      tutor: "rohit-mehra",
      rating: 4.7,
      reviewCount: 140,
      students: 980,
      pricePaise: 149900,
      mrpPaise: 199900,
      tone: "mint",
      icon: "brain",
      learn: ["Reading charts quickly", "Approximation", "Caselets", "Timed sets"],
      outcomes: ["20 timed DI sets"],
      prereqs: ["Basic arithmetic"],
      syllabus: syllabus([
        ["Speed", ["Approximation", "Percent tricks"]],
        ["Sets", ["Bar & line", "Pie charts", "Caselets"]],
      ]),
      batches: batches(149900, [{ days: [3, 6], time: "20:00", start: "2027-01-13", seats: [80, 61], weeks: 3 }]),
    },
    1,
  ),
  course(
    {
      slug: "low-level-design-basics",
      title: "Low-level design basics",
      short: "Classes, interfaces and the parking-lot question.",
      category: "System Design",
      level: "Intermediate",
      language: "English",
      tutor: "arjun-rao",
      rating: 4.8,
      reviewCount: 64,
      students: 290,
      pricePaise: 399900,
      mrpPaise: 599900,
      tone: "violet",
      icon: "server",
      learn: ["Modelling real objects", "Design patterns you need", "Writing extensible code"],
      outcomes: ["Four LLD case studies"],
      syllabus: syllabus([
        ["Principles", ["OOP refresh", "SOLID", "Patterns"]],
        ["Case studies", ["Parking lot", "Library system", "Splitwise", "Elevator"]],
      ]),
      batches: batches(399900, [{ days: [6, 0], time: "15:00", start: "2027-02-06", seats: [40, 33], weeks: 4 }]),
    },
    2,
  ),
  course(
    {
      slug: "campus-placement-starter",
      title: "Campus placement starter (2025 batch)",
      short: "Our first cohort course. Replaced by the DSA placement sprint.",
      category: "DSA",
      level: "Beginner",
      language: "English",
      tutor: "neha-kapoor",
      rating: 4.6,
      reviewCount: 210,
      students: 1200,
      pricePaise: 299900,
      mrpPaise: 399900,
      tone: "peach",
      icon: "code",
      status: "archived",
      learn: ["Basics of DSA and aptitude"],
      outcomes: ["Archived"],
      syllabus: syllabus([["Archived", ["Archived"]]]),
      batches: [],
    },
    3,
  ),
];

export const activeCourses = COURSES.filter((c) => c.status === "active");
export const getCourse = (slug: string) => COURSES.find((c) => c.slug === slug);
export const getTutor = (slug: string) => TUTORS.find((t) => t.slug === slug);
export const coursesByTutor = (slug: string) => activeCourses.filter((c) => c.tutor === slug);

export function upcomingBatches(limit = 3) {
  return activeCourses
    .flatMap((c) => c.batches.filter((b) => b.seatsLeft > 0).map((b) => ({ course: c, batch: b })))
    .sort((a, b) => a.batch.start.localeCompare(b.batch.start))
    .slice(0, limit);
}

export const lectureCount = (c: Course) => c.syllabus.reduce((n, m) => n + m.lectures.length, 0);
export const totalMinutes = (c: Course) => c.syllabus.reduce((n, m) => n + m.lectures.reduce((a, l) => a + l.mins, 0), 0);

/* ───────── FAQs ───────── */
export const HOME_FAQ = [
  { q: "What if I miss a live class?", a: "Every class is recorded. The recording shows up in your course within a few hours, and you can ask doubts on it the same way." },
  { q: "Are classes really live?", a: "Yes. Your tutor teaches live on fixed days each week. You can chat, raise your hand and ask questions while it happens." },
  { q: "How do I pay? Is there EMI?", a: "UPI, cards and netbanking all work. No-cost EMI is available on most credit cards for orders above ₹3,000." },
  { q: "Can I get a refund?", a: "Yes, within 7 days of your batch start if you have attended fewer than 3 classes. The refund policy page has the details." },
  { q: "Do I get a certificate?", a: "You get a certificate when you attend at least 60% of classes and submit the final assignment. Anyone can verify it online." },
  { q: "I am in second year. Is it too early?", a: "Not at all. The beginner courses are built for you, and starting early makes final year far calmer." },
];

export const HELP_FAQ: { topic: string; items: { q: string; a: string }[] }[] = [
  {
    topic: "Payments",
    items: [
      { q: "Which payment methods do you accept?", a: "UPI, debit and credit cards, netbanking and popular wallets. No-cost EMI is available on eligible cards." },
      { q: "My money was deducted but I am not enrolled", a: "This usually fixes itself within 15 minutes. If it does not, contact support with your payment ID and we will sort it out the same day." },
      { q: "Can I get a GST invoice?", a: "Yes. A GST invoice is emailed after payment and is always available under Payments in your account." },
    ],
  },
  {
    topic: "Classes",
    items: [
      { q: "How do I join a live class?", a: "Open the course and press Join. The button turns on 10 minutes before the class starts." },
      { q: "Can I switch to another batch?", a: "Yes, once per course, if the other batch has seats. Ask support before the second week." },
      { q: "Can I turn on my camera?", a: "Not in regular classes. You can chat, raise your hand and ask questions in the Q&A queue." },
    ],
  },
  {
    topic: "Recordings",
    items: [
      { q: "When are recordings available?", a: "Usually within 3 hours of the class ending." },
      { q: "How long can I watch recordings?", a: "For 12 months from your batch start date." },
    ],
  },
  {
    topic: "Certificates",
    items: [
      { q: "How do I earn a certificate?", a: "Attend at least 60% of classes and submit the final assignment." },
      { q: "How can a company verify my certificate?", a: "Every certificate has an ID. Anyone can check it on our Verify certificate page." },
    ],
  },
  {
    topic: "Refunds",
    items: [
      { q: "How do I ask for a refund?", a: "Go to Payments, pick the order and press Request refund. You will hear back within 2 working days." },
      { q: "How long does a refund take?", a: "5 to 7 working days after approval, back to the original payment method." },
    ],
  },
];

/* ───────── testimonials (descriptors only; real names/companies need written permission) ───────── */
export const TESTIMONIALS = [
  { name: "Aditi", role: "SDE-1, fintech startup", text: "I had solved 300 problems and still froze in interviews. Two mock rounds here fixed that faster than another 300 would have.", seed: GIRL(4), rotate: -2 },
  { name: "Harsh", role: "Analyst, consulting firm", text: "The aptitude shortcuts are silly-simple. I finished my test with 6 minutes to spare.", seed: BOY(3), rotate: 1.5 },
  { name: "Fatima", role: "Associate engineer, IT services", text: "Classes at 9 PM meant I never had to choose between college and prep.", seed: GIRL(5), rotate: -1 },
  { name: "Siddharth", role: "SDE intern, SaaS company", text: "Arjun's design classes made me stop memorising diagrams and start reasoning.", seed: BOY(2), rotate: 2 },
];

/* ───────── free demos ───────── */
export const DEMOS = [
  { id: "d1", title: "How to approach any DP problem", tutor: "neha-kapoor", date: "2026-12-19", time: "19:00", mins: 60, seats: 400, registered: 312 },
  { id: "d2", title: "Aptitude: 10 shortcuts in 45 minutes", tutor: "rohit-mehra", date: "2026-12-20", time: "11:00", mins: 45, seats: 500, registered: 188 },
  { id: "d3", title: "Your first system design answer", tutor: "arjun-rao", date: "2026-12-22", time: "20:00", mins: 60, seats: 300, registered: 97 },
];

/* ───────── blog ───────── */
export const BLOG_CATEGORIES = ["All", "Placement tips", "Company guides", "Free resources"] as const;
export const POSTS = [
  { slug: "a-6-week-plan-for-placement-season", title: "A 6-week plan for placement season (that you will stick to)", category: "Placement tips", excerpt: "Most plans fail by week two. This one is built around a busy final-year timetable.", mins: 7, date: "2026-12-02", tone: "peach" as Tone },
  { slug: "how-service-company-tests-are-structured", title: "How service-company tests are usually structured", category: "Company guides", excerpt: "Sections, timings and where most students lose marks, from 400 recent test takers.", mins: 9, date: "2026-11-24", tone: "violet" as Tone },
  { slug: "free-dsa-sheet-150-problems", title: "Free DSA sheet: 150 problems, grouped by pattern", category: "Free resources", excerpt: "Our own list, with a note on why each problem is there. Download it, print it, tick it off.", mins: 4, date: "2026-11-18", tone: "dark" as Tone },
  { slug: "tell-me-about-yourself-template", title: "'Tell me about yourself': a template that does not sound like one", category: "Placement tips", excerpt: "Three parts, ninety seconds, zero clichés. With examples from real students.", mins: 6, date: "2026-11-09", tone: "mint" as Tone },
  { slug: "product-company-loop-explained", title: "What actually happens in a product-company interview loop", category: "Company guides", excerpt: "Online assessment to offer, step by step, and what each round is really testing.", mins: 11, date: "2026-10-28", tone: "violet" as Tone },
  { slug: "free-aptitude-formula-sheet", title: "Free aptitude formula sheet (one page)", category: "Free resources", excerpt: "Every formula we use in class, on one page you can stick on your wall.", mins: 3, date: "2026-10-15", tone: "peach" as Tone },
];

/* ───────── certificates (for /verify) ───────── */
export const CERTIFICATES: Record<string, { name: string; course: string; issued: string }> = {
  "CERT-2026-0042": { name: "Ananya Rao", course: "DSA placement sprint", issued: "2026-10-30" },
  "CERT-2026-0107": { name: "Vikram Singh", course: "Quant & reasoning in 30 days", issued: "2026-11-15" },
  "CERT-2026-0211": { name: "Aarav Verma", course: "Resume clinic: get shortlisted", issued: "2026-11-28" },
};

/* ───────── platform numbers (from data, used on Home/About) ───────── */
export const STATS = {
  students: activeCourses.reduce((n, c) => n + c.students, 0),
  tutors: TUTORS.filter((t) => t.approved).length,
  courses: activeCourses.length,
  avgRating: Math.round((activeCourses.reduce((n, c) => n + c.rating, 0) / activeCourses.length) * 10) / 10,
};
