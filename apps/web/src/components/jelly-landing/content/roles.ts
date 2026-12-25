// What people might want their agent to be, and the shape that goes with it.
// The list follows what agents are really built for (research, assistance, support, code, data, marketing, sales,
// HR, finance, law, teaching) and how they are named: nearly always after the job.
import { FLAVOUR_NAMES, type FlavourName } from '../jelly/flavours';
import { MOLDS } from '../jelly/molds';

export interface Role {
  /** Goes on the wall. */
  word: string;
  mold: string;
  flavour: FlavourName;
  /** How it goes in a sentence, when that is not simply the word. */
  say?: string;
  /** What it is called on the page with the student, when not by its word. */
  called?: string;
  /** What he gets done as one: "As a writer, he ..." */
  does?: string;
}

/** The ones he tries on by himself while nobody is asking. The word goes on the wall; `say` is how it goes in a sentence. */
export const PARADE: Role[] = [
  { word: 'DSA', mold: 'code', flavour: 'lime', say: 'DSA tutor', does: 'teaches one pattern at a time, live, then sets the problems that lock it in.' },
  { word: 'Aptitude', mold: 'calculator', flavour: 'lemon', say: 'aptitude coach', does: 'shows the shortcut for every question type, then times you on it.' },
  { word: 'Core CS', mold: 'book', flavour: 'blueberry', say: 'core CS tutor', does: 'turns OS, DBMS and networks into answers you can say out loud.' },
  { word: 'System design', mold: 'gear', flavour: 'grape', say: 'system design mentor', does: 'draws the design with you, box by box, the way interviewers ask for it.' },
  { word: 'Interview', mold: 'chat', flavour: 'strawberry', say: 'mock interviewer', does: 'runs a real round with you and tells you honestly how it went.' },
  { word: 'Resume', mold: 'pencil', flavour: 'orange', say: 'resume reviewer', does: 'cuts the fluff and makes every line say what you actually did.' },
  { word: 'HR round', mold: 'people', flavour: 'mint', say: 'HR round coach', does: 'practises “tell me about yourself” until it sounds like you.' },
  { word: 'Live class', mold: 'cap', flavour: 'cola', say: 'live tutor', does: 'teaches on fixed days each week, so your prep has a rhythm.' },
  { word: 'Doubts', called: 'Ask doubts', mold: 'bulb', flavour: 'lemon', say: 'doubt solver', does: 'answers your doubt at 1\u00a0am, and passes the hard ones to your tutor.' },
  { word: 'Tests', mold: 'clipboard', flavour: 'blueberry', say: 'test setter', does: 'sets timed tests that feel like the real thing, and marks them fairly.' },
  { word: 'GD', mold: 'megaphone', flavour: 'strawberry', say: 'GD coach', does: 'helps you speak first in the group discussion, and say something worth hearing.' },
  { word: 'Companies', mold: 'briefcase', flavour: 'grape', say: 'company guide', does: 'knows how each kind of company runs its rounds, and preps you for those.' },
  { word: 'Progress', mold: 'chart', flavour: 'mint', say: 'progress tracker', does: 'shows where you lost marks and what to fix next.' },
  { word: 'Planning', mold: 'calendar', flavour: 'orange', say: 'study planner', does: 'fits the week around your college timetable, not the other way round.' },
  { word: 'Revision', mold: 'clock', flavour: 'lime', say: 'revision buddy', does: 'brings back what you learnt just before you forget it.' },
  { word: 'Offer', mold: 'trophy', flavour: 'cola', say: 'cheerleader', does: 'celebrates the offer letter with you. Loudly.' },
];

/** Shape: the words that call for it. */
const BOOK = `
code: dsa leetcode coding problems problem dp recursion arrays array graphs graph trees tree algorithms algorithm algo
calculator: aptitude quant quantitative reasoning puzzles puzzle verbal percentages
book: core cs os dbms networks networking cn oops oop
gear: design hld lld architecture scalability
chat: interview interviews mock mocks interviewer technical
pencil: resume cv portfolio
people: hr behavioural behavioral
cap: class classes lecture lectures tutor tutors
bulb: doubt doubts question
clipboard: test tests exam exams quiz quizzes assessment oa
megaphone: gd discussion communication speaking
briefcase: company companies service product startup placement placements offcampus oncampus
chart: progress score scores marks rank
calendar: plan planner timetable routine
clock: revision revise
trophy: offer offers job package selection selected
pencil: writer author novelist poet blogger copywriter scriptwriter copy journalist scribe screenwriter ghostwriter storyteller reporter essayist pen pencil writing write blog blogs content newsletter proofreader grammar script scripts resume cv caption captions
nib: designer design ux ui figma logo logos brand branding graphic graphics vector layout
magnifier: researcher research detective investigator sleuth spy search searcher inspector sherlock seo scholar competitor competitors facts factchecker secret
code: coder code coding developer programmer dev software debugger debug frontend backend fullstack webmaster web website websites webpage page app apps devops api sql python javascript typescript java hacker database infrastructure
headset: support customer customers helpdesk service callcenter helpline complaints refunds voice
megaphone: marketer marketing advertiser ads ad advertising promoter announcer publicist publicity growth campaign campaigns pr hype cheerleader
chart: data statistician forecaster economist numbers stats excel spreadsheet spreadsheets bi reports reporting insights trends trend dashboard metrics
scales: lawyer legal law judge solicitor attorney barrister mediator advocate contract contracts paralegal vakil
people: hr recruiter recruiting recruitment hiring headhunter talent people onboarding team staff workforce
cap: teacher tutor professor lecturer educator teaching tutoring student homework exam exams quiz learning study university college guruji masterji
phone: sales salesperson salesman saleswoman seller sdr bdr closer telecaller caller outreach leads leadgen prospecting prospector calls
calculator: accountant accounting accounts bookkeeper bookkeeping budgeter budget budgets budgeting tax taxes ca invoice invoices invoicing payroll expense expenses cfo finance finances financial maths math calculator
brush: painter artist illustrator paint painting art illustration image images picture pictures drawing sketch decorator stylist
calendar: secretary scheduler scheduling schedule calendar organiser organizer pa ea va virtual reminder reminders meeting meetings event events appointment appointments day
rocket: founder cofounder astronaut launcher launch nasa startup startups innovator
whistle: referee motivation motivator accountability habit habits captain whistle life
briefcase: strategy business ceo coo cmo boss entrepreneur career careers job jobs interview interviews corporate procurement account
clipboard: project projects product pm scrum agile tester testing test qa quality compliance auditor audit todo todos checklist task tasks coordinator supply inventory logistics
mail: email emails inbox mail postman mailman emailer correspondent courier messenger postie gmail outlook
chat: translator translation interpreter language languages chatbot greeter negotiator negotiation talker gossip english hindi spanish french chat whatsapp
book: librarian historian reader reading school book books bookworm summary summaries summariser summarizer notes note notetaker transcript transcripts minutes docs document documents documentation knowledge wiki
bulb: inventor thinker genius brainstormer brainstorm brainstorming philosopher idea ideas creative creativity prompt prompts
coin: banker bank money saver savings cashier treasurer investor investing investment investments crypto trader trading stock stocks wealth loan loans
heart: social instagram tiktok twitter linkedin community influencer therapist friend dost matchmaker carer caregiver companion dating romantic lover valentine boyfriend girlfriend bestie wellness
shield: security bodyguard guard protector moderator bouncer guardian antivirus privacy safety fraud risk
gear: ops operations operator automation automator workflow workflows factory mechanical orchestrator admin administrator system systems process
bell: receptionist reception frontdesk concierge bell
camera: photographer photo photos videographer video videos filmmaker vlogger cameraman youtube reels
clock: timekeeper alarm timer clock
star: critic celebrity star superstar reviews
football: footballer football soccer
👑: king queen prince princess ruler royal maharaja
📰: news newspaper digest headlines
🎉: party celebration
chef: chef cook kitchen recipe recipes caterer cooking meal meals food masterchef
pin: local explorer navigator tourist maps map directions
plane: pilot traveller traveler travel trip holiday flight flights steward tours
wrench: plumber mechanic fixer handyman repairman technician repair
music: dj musician composer producer band playlist music
cup: barista waiter tea chai coffee waitress
house: realtor landlord housekeeper broker home house estate property rent
trophy: champion winner athlete sportsman
flask: chemist alchemist lab biologist science
key: locksmith doorman password passwords access
dumbbell: trainer gym bodybuilder lifter fitness gymbro
cloud: weatherman meteorologist weather cloud
bed: hotelier sleeper napper sleep
🩺: doctor nurse physician medic vet surgeon
🦷: dentist
🌷: florist flower tulip
🪴: gardener plant botanist
🌵: cactus
🌳: tree environmentalist
🐱: cat kitten kitty billi
🐶: dog puppy doggo kutta
🦊: fox
🐙: octopus squid
🦄: unicorn
🐻: bear teddy
🐸: frog
🦆: duck
🐟: fish goldfish
🐝: bee
🦋: butterfly
🐢: turtle tortoise
🦖: dinosaur dino trex
🐉: dragon
🐧: penguin
🦉: owl
🐘: elephant hathi
🦁: lion sher
🐯: tiger
🐵: monkey bandar
🐼: panda
🐰: rabbit bunny
🐴: horse
🐷: pig
🐔: chicken hen murgi
🐍: snake
🦈: shark
🐋: whale
🐬: dolphin
🦇: bat vampire batman dracula
⚓: pirate sailor
🎩: magician butler gentleman
🤠: cowboy
👻: ghost bhoot
👽: alien
⚡: electrician superhero hero lightning
🎸: guitarist rockstar guitar rocker
🥁: drummer tabla
🎹: pianist piano
🎻: violinist violin
🎤: singer rapper comedian comic host podcaster
🎬: movie movies film
🎭: actor actress drama
🎮: gamer streamer game
♟️: chess
🏏: cricketer cricket batsman bowler
🏀: basketball
🎾: tennis
🥊: boxer fighter boxing
🏄: surfer
🚲: cyclist bike cycle bicycle
🏍️: biker motorcycle
🚗: driver car racer chauffeur
🚕: taxi cab
🚒: firefighter fireman
🚓: police cop policeman
🚚: trucker delivery mover truck
🚜: farmer tractor kisan
🧹: cleaner maid janitor bai
✂️: barber hairdresser
🧵: tailor seamstress
💄: makeup beautician
👗: fashion model
👟: runner sneaker
🍕: pizza
🍔: burger
🍩: donut doughnut
🍦: icecream
🎂: birthday baker cake
🍣: sushi
🍎: nutritionist dietitian apple
🍌: banana
🥑: avocado
🌮: taco
🧁: cupcake
🥟: momo dumpling
🥭: mango
🌍: geographer world earth
🌙: astrologer moon
☀️: sun optimist
🔥: fire hot
💎: jeweller jeweler diamond
🧲: recruiter magnet headhunter
🤡: clown joker
🎁: gift santa
🧠: psychologist brain psychiatrist
🔮: psychic oracle fortuneteller
🧸: babysitter nanny toy
🛒: shopper grocer shopping
🎒: student
💍: wedding
🪑: carpenter furniture
`;
/** Words that only say what kind of worker it is. "Travel assistant" is about travel, so these come last. */
const TITLES = `
calendar: assistant planner executive
briefcase: manager strategist consultant advisor adviser director lead head officer partner associate
chart: analyst
whistle: coach
gear: engineer
flask: scientist
house: architect
clipboard: reviewer checker tracker monitor
pencil: editor
magnifier: finder scout hunter scraper
wrench: builder maker
bulb: creator
cap: mentor guru
headset: helper rep representative
pin: guide
🤖: robot android bot
🥷: ninja assassin
🧙: wizard witch sorcerer
`;

const read = (text: string) => {
  const index = new Map<string, string>();
  for (const line of text.trim().split('\n')) { const [mold, words] = line.split(': '); for (const w of words.split(' ')) if (!index.has(w)) index.set(w, mold); }
  return index;
};
const subjects = read(BOOK), titles = read(TITLES);
for (const name of Object.keys(MOLDS)) if (name !== 'ball' && !subjects.has(name)) subjects.set(name, name);

const find = (index: Map<string, string>, w: string) => index.get(w) ?? (w.endsWith('s') ? index.get(w.slice(0, -1)) : undefined) ?? (w.endsWith('es') ? index.get(w.slice(0, -2)) : undefined);
/** The last word that means something, because that is usually the noun. */
const last = (index: Map<string, string>, words: string[]) => [...words].reverse().map((w) => find(index, w.toLowerCase())).find(Boolean);

const LEADING = /^(a|an|the|my|our|your|some|good|great|best|really|very|be|is|it|him|her|them|make|want|need|i|to|into|like|me|please)$/i;
const BLAND = /^(agent|assistant|ai|bot|someone|somebody|something|person|one|guy|tool|helper)$/i;
const SHORT = new Set('dsa gd os dbms oops cs cn oa hld lld hr seo qa pm ceo cfo cto coo cmo pr ai dj pa ea va ca ux ui sdr bdr crm api sql mc tv vc vp pt'.split(' '));
const picture = /\p{Extended_Pictographic}/u;

/** HR, SEO and the like stay in capitals. */
const capitals = (text: string) => text.split(' ').map((w) => (SHORT.has(w.toLowerCase()) ? w.toUpperCase() : w)).join(' ');

/** Make sense of whatever was typed. Null while there is nothing to go on. */
export function roleFor(text: string, not?: FlavourName): Role | null {
  const typed = text.trim();
  if (!typed) return null;
  let hash = 7; for (const c of typed.toLowerCase()) hash = (hash * 31 + c.codePointAt(0)!) % 9973;
  const pick = (f?: FlavourName) => (f && f !== not ? f : FLAVOUR_NAMES[hash % FLAVOUR_NAMES.length] !== not ? FLAVOUR_NAMES[hash % FLAVOUR_NAMES.length] : FLAVOUR_NAMES[(hash + 1) % FLAVOUR_NAMES.length]);

  const drawn = [...new Intl.Segmenter().segment(typed)].map((s) => s.segment).find((s) => picture.test(s));
  if (drawn) return { word: 'Ta-da', mold: drawn, flavour: pick() };

  let words = typed.replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, ' ').split(/\s+/).filter(Boolean);
  const from = words.findIndex((w) => !LEADING.test(w)); if (from > 0) words = words.slice(from);
  if (!words.length) return null;
  // "a travel writer who can cook" is a writer, but "an agent for my taxes" is about taxes
  const stop = words.findIndex((w, i) => i > 0 && /^(who|that|which|for|with|to|and)$/i.test(w));
  let main = stop > 0 ? words.slice(0, stop) : words, rest = stop > 0 ? words.slice(stop + 1) : [];
  if (rest.length && main.every((w) => BLAND.test(w))) { const n = rest.findIndex((w) => !LEADING.test(w)); if (n >= 0) { main = rest.slice(n); rest = []; } }

  const end = main[main.length - 1].toLowerCase(), begun = end.length > 3 ? [...subjects.keys()].find((k) => k.startsWith(end)) : undefined;
  const mold = last(subjects, main) ?? last(subjects, rest) ?? last(titles, main) ?? (begun && subjects.get(begun)) ?? (main.every((w) => BLAND.test(w)) ? 'ball' : [...main[0]][0].toUpperCase());
  let name = ''; for (const w of main) { if (name && name.length + w.length > 22) break; name = name ? `${name} ${w}` : w.slice(0, 22); }
  name = capitals(name);
  const word = [...name][0].toUpperCase() + [...name].slice(1).join(''), known = PARADE.find((r) => r.word === word) ?? PARADE.find((r) => r.mold === mold);
  return { word, mold, flavour: pick(known?.flavour) };
}

/** How a role goes in a sentence: "support agent", "HR manager", "writer". */
export const spoken = ({ word, say }: Role) => say ?? (/^[A-Z]{2}/.test(word) ? word : word.charAt(0).toLowerCase() + word.slice(1));

/** A or an, by ear: a UX designer, an HR manager. */
export function article(phrase: string) {
  const w = capitals(phrase.trim()).split(' ')[0];
  if (/^[A-Z]{2,}$/.test(w)) return /^[AEFHILMNORSX]/.test(w) ? 'an' : 'a';
  return /^[aeiou]/i.test(w) && !/^(uni|use|eu|one)/i.test(w) ? 'an' : 'a';
}
