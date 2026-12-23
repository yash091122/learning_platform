/* Mock data for the UI. Replaced by API calls in later phases. */
import { BOY } from "./avatars";

export const student = { name: "Aarav", fullName: "Aarav Verma", progress: 76, avatarSeed: BOY(4) };

export type Tone = "dark" | "violet" | "peach" | "mint";

export type Course = {
  id: string;
  category: string;
  overline: string;
  title: string;
  tone: Tone;
  icon: "code" | "brain" | "server" | "chat";
  students: number;
  lessonsDone: number;
  lessonsTotal: number;
  tutor: string;
  status: "ongoing" | "upcoming" | "completed";
  batch: string; // batch name shown in the workspace header
  pending?: string[]; // tags for pending work on the card
  modules: { title: string; lessons: string[] }[]; // lesson count adds up to lessonsTotal; the first lessonsDone are done
};

const mod = (title: string, lessons: string[]) => ({ title, lessons });

export const categories = ["All", "DSA", "Aptitude", "System Design", "Interviews"] as const;

export const courses: Course[] = [
  {
    id: "dsa-mastery",
    status: "ongoing",
    batch: "Mon, Wed, Fri · 7 PM",
    pending: ["1 assignment", "1 test"],
    category: "DSA",
    overline: "Crack the coding round",
    title: "Data structures & algorithms mastery",
    tone: "dark",
    icon: "code",
    students: 43,
    lessonsDone: 18,
    lessonsTotal: 32,
    tutor: "Neha Kapoor",
    modules: [
      mod("Arrays & hashing", ["Two pointers", "Sliding window", "Prefix sums", "Hash map patterns", "Sorting tricks", "Practice set"]),
      mod("Recursion & backtracking", ["Thinking recursively", "Subsets", "Permutations", "N-Queens", "Practice set"]),
      mod("Linked lists, stacks & queues", ["Reversal patterns", "Fast & slow pointers", "Monotonic stack", "Queues & deques", "Practice set"]),
      mod("Trees", ["Traversals", "BST basics", "Lowest common ancestor", "Tree DP", "Practice set"]),
      mod("Graphs", ["BFS & DFS patterns", "Topological sort", "Shortest paths", "Union find", "Practice set"]),
      mod("Dynamic programming", ["From recursion to DP", "0/1 knapsack", "Unbounded knapsack", "DP on strings", "DP on grids", "Mock interview"]),
    ],
  },
  {
    id: "quant-aptitude",
    status: "ongoing",
    batch: "Tue, Thu · 9 PM",
    pending: ["1 test"],
    category: "Aptitude",
    overline: "Numbers made simple",
    title: "Quant & logical reasoning sprint",
    tone: "violet",
    icon: "brain",
    students: 12,
    lessonsDone: 9,
    lessonsTotal: 20,
    tutor: "Rohit Mehra",
    modules: [
      mod("Speed maths", ["Multiplication tricks", "Squares & roots", "Fractions, fast", "Approximation"]),
      mod("Arithmetic", ["Percentages", "Ratios", "Profit & loss", "Time & work", "Time, speed & distance", "Simple & compound interest"]),
      mod("Logical reasoning", ["Seating arrangement", "Blood relations", "Syllogisms", "Coding-decoding", "Puzzles"]),
      mod("Data interpretation", ["Tables", "Bar & pie charts", "Caselets"]),
      mod("Mock tests", ["Sectional mock", "Full-length mock"]),
    ],
  },
  {
    id: "system-design",
    status: "ongoing",
    batch: "Tue, Sat · 6:30 PM",
    pending: ["1 assignment"],
    category: "System Design",
    overline: "Think like a senior",
    title: "System design for freshers",
    tone: "peach",
    icon: "server",
    students: 27,
    lessonsDone: 4,
    lessonsTotal: 16,
    tutor: "Arjun Rao",
    modules: [
      mod("Foundations", ["How the web works", "Latency & throughput", "Scaling up vs out", "Back-of-envelope maths"]),
      mod("Building blocks", ["Load balancers", "Caching", "Databases & indexes", "Queues", "CDNs"]),
      mod("Case studies", ["URL shortener", "Chat app", "News feed", "Rate limiter", "File storage"]),
      mod("Interview practice", ["Mock round", "Review & feedback"]),
    ],
  },
  {
    id: "hr-interviews",
    status: "ongoing",
    batch: "Thu · 8:45 PM",
    pending: ["1 late"],
    category: "Interviews",
    overline: "Speak with confidence",
    title: "HR & behavioural interview lab",
    tone: "mint",
    icon: "chat",
    students: 19,
    lessonsDone: 6,
    lessonsTotal: 10,
    tutor: "Priya Shah",
    modules: [
      mod("Your story", ["Tell me about yourself", "Strengths & weaknesses", "Why this company?"]),
      mod("Behavioural rounds", ["The STAR method", "Conflict stories", "Failure stories", "Leadership moments"]),
      mod("The final round", ["Talking about salary", "Questions to ask them", "Mock HR round"]),
    ],
  },
  {
    id: "core-cs",
    status: "upcoming",
    batch: "Mon, Wed · 8 PM · starts in 9 days",
    category: "DSA",
    overline: "Starts soon",
    title: "Core CS: OS, DBMS & networks",
    tone: "violet",
    icon: "server",
    students: 31,
    lessonsDone: 0,
    lessonsTotal: 9,
    tutor: "Karan Iyer",
    modules: [
      mod("Operating systems", ["Processes & threads", "Scheduling", "Deadlocks"]),
      mod("DBMS", ["Normalisation", "Transactions", "Indexing"]),
      mod("Networks", ["OSI & TCP/IP", "HTTP & DNS", "Interview round-up"]),
    ],
  },
  {
    id: "resume-clinic",
    status: "completed",
    batch: "Sat · 11 AM · finished",
    category: "Interviews",
    overline: "Completed",
    title: "Resume clinic: get shortlisted",
    tone: "mint",
    icon: "chat",
    students: 58,
    lessonsDone: 6,
    lessonsTotal: 6,
    tutor: "Sana Qureshi",
    modules: [
      mod("Build it", ["What recruiters scan", "Bullet points that land", "Projects section"]),
      mod("Polish it", ["ATS basics", "One-page edits", "Live resume review"]),
    ],
  },
];

export const ongoingCourses = courses.filter((c) => c.status === "ongoing");
export const getStudentCourse = (id: string) => courses.find((c) => c.id === id);

export const monthly = [
  { month: "Sept", lessons: 23, tone: "brand" },
  { month: "Oct", lessons: 43, tone: "violet" },
  { month: "Nov", lessons: 12, tone: "muted" },
] as const;

export const weekly = [
  { day: "Mon", value: 39 },
  { day: "Tue", value: 14 },
  { day: "Wed", value: 48 },
  { day: "Thu", value: 24 },
  { day: "Fri", value: 22 },
];

export const monthlyBars = [
  { day: "Jul", value: 28 },
  { day: "Aug", value: 41 },
  { day: "Sep", value: 23 },
  { day: "Oct", value: 43 },
  { day: "Nov", value: 34 },
];

export type ClassItem = {
  id: string;
  title: string;
  course: string;
  tutor: string;
  time: string;
  duration: string;
  live?: boolean;
  tone: Tone;
  courseId: string;
};

export const scheduleByDay: Record<number, ClassItem[]> = {
  0: [
    { id: "c1", title: "Dynamic programming: knapsack", course: "DSA mastery", courseId: "dsa-mastery", tutor: "Neha Kapoor", time: "7:00 PM", duration: "90 min", live: true, tone: "dark" },
    { id: "c2", title: "Time & work shortcuts", course: "Quant sprint", courseId: "quant-aptitude", tutor: "Rohit Mehra", time: "9:00 PM", duration: "60 min", tone: "violet" },
  ],
  1: [{ id: "c3", title: "Designing a URL shortener", course: "System design", courseId: "system-design", tutor: "Arjun Rao", time: "6:30 PM", duration: "75 min", tone: "peach" }],
  2: [],
  3: [
    { id: "c4", title: "Graphs: BFS & DFS patterns", course: "DSA mastery", courseId: "dsa-mastery", tutor: "Neha Kapoor", time: "7:00 PM", duration: "90 min", tone: "dark" },
    { id: "c5", title: "Tell me about yourself", course: "Interview lab", courseId: "hr-interviews", tutor: "Priya Shah", time: "8:45 PM", duration: "45 min", tone: "mint" },
  ],
  4: [{ id: "c6", title: "Probability puzzles", course: "Quant sprint", courseId: "quant-aptitude", tutor: "Rohit Mehra", time: "8:00 PM", duration: "60 min", tone: "violet" }],
  5: [{ id: "c7", title: "Weekend mock test", course: "DSA mastery", courseId: "dsa-mastery", tutor: "Neha Kapoor", time: "11:00 AM", duration: "120 min", tone: "dark" }],
  6: [],
};

/* Stat card mini charts: last 7 days, Monday first. */
export const weekDays = ["M", "T", "W", "T", "F", "S", "S"];
export const lessonsByDay = [8, 12, 6, 14, 10, 16, 12];
export const hoursByDay = [4, 6, 5, 8, 7, 9, 11];
export const attendanceByWeek = [84, 88, 86, 90, 89, 93, 92];
export const testsByWeek = [1, 2, 1, 3, 2, 2, 3];
