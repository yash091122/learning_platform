// The icons of /landing-new-9, drawn: flat shapes in ink and pastel red, one laid over the other, with a soft light from the top left.
// Each takes the place of the shape of the same name in objects.ts. 240 x 240, y down.

/** `R` red, `K` ink, `P` what lies on red. `r`, `p`, `d` are plain, for lines: red, on red, on ink. */
const PAINT = {
  page: { R: ['#ff9490', '#ee3b3e'], K: ['#54212b', '#1c070b'], P: ['#ffffff', '#ffe0de'], r: '#fb5a59', p: '#ffffff', d: '#ffe4e1' },
  /** On a card that has turned red, what was red is white. */
  red: { R: ['#ffffff', '#ffd3d0'], K: ['#54212b', '#1c070b'], P: ['#ef4a4b', '#cf3031'], r: '#ffffff', p: '#dd3c3d', d: '#ffe4e1' },
  /** On the pages' charcoal cards, where the ink would not show. */
  dark: { R: ['#ff9490', '#ee3b3e'], K: ['#fffaf8', '#dfd1cd'], P: ['#ffffff', '#ffe0de'], r: '#fb5a59', p: '#ffffff', d: '#a8605f' },
};
export type On = keyof typeof PAINT;
/** The two the landing draws. */
export type Printed = Exclude<On, 'dark'>;
type Fill = 'R' | 'K' | 'P';

/** A shape with the light on its upper left rim. */
const lit = (fill: Fill, shape: (more: string) => string, id: string) => `<clipPath id="${id}">${shape('')}</clipPath>${shape(`fill="url(#${fill})"`)}<g clip-path="url(#${id})">${shape('fill="none" stroke="url(#rim)" stroke-width="7"')}</g>`;
let made = 0; const next = () => `c${made++}`;
const card = (fill: Fill, x: number, y: number, w: number, h: number, r: number, turn = 0) => `<g transform="rotate(${turn} ${x + w / 2} ${y + h / 2})">${lit(fill, (m) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${m}/>`, next())}</g>`;
const ball = (fill: Fill, x: number, y: number, r: number) => lit(fill, (m) => `<circle cx="${x}" cy="${y}" r="${r}" ${m}/>`, next());
const shape = (fill: Fill, d: string) => lit(fill, (m) => `<path d="${d}" ${m}/>`, next());
const line = (c: 'r' | 'p' | 'd', w: number, d: string, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const dot = (c: 'r' | 'p' | 'd', x: number, y: number, r: number, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`;
const tick = (c: 'r' | 'p' | 'd', x: number, y: number, s: number, w: number) => line(c, w, `M${x - s} ${y}l${s * 0.7} ${s * 0.7}L${x + s} ${y - s * 0.7}`);
const star = (x: number, y: number, s: number) => `M${x} ${y - s}Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z`;
const faint = 'opacity=".45"';
/** Head and shoulders, standing on `foot`. */
const bust = (fill: Fill, x: number, foot: number, s: number) => shape(fill, `M${x - 62 * s} ${foot}v${-14 * s}a${62 * s} ${56 * s} 0 0 1 ${124 * s} 0v${14 * s}q0 ${10 * s} ${-10 * s} ${10 * s}h${-104 * s}q${-10 * s} 0 ${-10 * s} ${-10 * s}Z`) + ball(fill, x, foot - 112 * s, 35 * s);

const node = (fill: Fill, x: number, y: number, s = 23) => card(fill, x - s, y - s, s * 2, s * 2, s * 0.62);
const branch = (x: number, y: number, u: number, v: number) => `M${x} ${y}C${x} ${(y + v) / 2 + 8} ${u} ${(y + v) / 2 - 8} ${u} ${v}`;

const DRAWINGS: Record<string, () => string> = {
  // DSA: a tree, and the way down to the right leaf
  code: () => [[174, 122, 148, 202], [174, 122, 207, 202], [66, 122, 33, 202], [120, 44, 174, 122]].map(([a, b, c, d]) => `<path d="${branch(a, b, c, d)}" fill="none" stroke="#2a0d13" stroke-width="10"/>`).join('')
    + line('r', 12, branch(120, 44, 66, 122)) + line('r', 12, branch(66, 122, 92, 202))
    + node('K', 174, 122) + node('K', 33, 202, 20) + node('K', 148, 202, 20) + node('K', 207, 202, 20) + node('R', 120, 44, 28) + node('R', 66, 122) + node('R', 92, 202, 22) + dot('p', 120, 44, 9) + dot('p', 66, 122, 7) + tick('p', 92, 202, 9, 6),
  // aptitude
  calculator: () => card('K', 46, 16, 148, 208, 34) + card('R', 64, 34, 112, 56, 18) + dot('p', 101, 53, 7) + dot('p', 139, 71, 7) + line('p', 7, 'M136 48L104 76')
    + [118, 152, 186].flatMap((y) => [82, 120].map((x) => dot('d', x, y + 2, 12, y === 118 ? '' : 'opacity=".9"'))).join('') + dot('d', 158, 120, 12) + card('R', 145, 141, 26, 60, 13),
  // core CS: a terminal, with another behind it
  book: () => card('R', 56, 30, 168, 136, 28) + card('K', 16, 62, 184, 146, 30) + dot('r', 44, 88, 7) + dot('d', 66, 88, 7) + dot('d', 88, 88, 7, faint) + line('r', 14, 'M54 124l28 24l-28 24') + line('d', 14, 'M106 174h44'),
  // system design: a rack, one of them at work
  gear: () => [[22, 24, 'K'], [34, 94, 'R'], [22, 164, 'K']].map(([x, y, f]) => { const c = f === 'R' ? 'p' : 'd', q = +y + 28; return card(f as Fill, +x, +y, 184, 56, 22) + dot(f === 'R' ? 'p' : 'r', +x + 30, q, 8) + dot(c, +x + 54, q, 8, faint) + line(c, 9, `M${+x + 100} ${q}h${f === 'R' ? 56 : 40}`); }).join(''),
  // an interview over video
  chat: () => card('K', 30, 30, 180, 140, 30) + `<clipPath id="in"><rect x="44" y="44" width="152" height="112" rx="18"/></clipPath><g clip-path="url(#in)"><rect x="44" y="44" width="152" height="112" fill="#fff" opacity=".1"/>${bust('R', 120, 164, 0.72)}</g>` + dot('r', 180, 60, 6) + card('K', 10, 182, 220, 26, 13) + line('d', 6, 'M104 195h32'),
  // the CV, and it is through
  pencil: () => card('R', 66, 20, 128, 176, 26, 9) + card('K', 38, 28, 136, 184, 28) + card('R', 56, 48, 42, 46, 14) + line('d', 9, 'M116 60h34M116 82h22') + line('d', 9, 'M62 120h88M62 144h88M62 168h40', 'opacity=".8"') + ball('R', 172, 188, 33) + tick('p', 172, 188, 14, 9),
  // the HR round: you, telling about yourself
  people: () => bust('K', 86, 212, 1.02) + shape('R', 'M136 22h66q26 0 26 26v36q0 26-26 26h-34l-24 20q-6 4-6-4v-17q-28-3-28-25V48q0-26 26-26Z') + line('p', 9, 'M138 54h62M138 78h36'),
  // a live class
  cap: () => card('K', 14, 32, 212, 146, 32) + line('d', 9, 'M44 146h52', faint) + line('d', 9, 'M44 124h30', faint) + ball('R', 128, 106, 36) + `<path d="M118 90q0-5 5-3l22 16q4 3 0 6l-22 16q-5 2-5-3Z" fill="p" stroke="p" stroke-width="3" stroke-linejoin="round"/>` + card('R', 32, 50, 44, 22, 11) + dot('p', 45, 61, 4.5) + line('p', 5, 'M56 61h9') + `<rect x="108" y="176" width="24" height="24" fill="#2a0d13"/>` + card('K', 70, 196, 100, 20, 10),
  // a question, sent
  bulb: () => card('R', 104, 98, 118, 92, 30) + shape('R', 'M168 180h34v28q0 9-8 4Z') + shape('K', 'M50 20h106q34 0 34 34v68q0 34-34 34H92l-34 32q-8 6-8-4v-28q-34-2-34-34V54q0-34 34-34Z') + line('r', 14, 'M82 68q2-20 22-20q22 0 22 19q0 12-13 18q-10 5-10 15') + dot('r', 103, 126, 9),
  clipboard: () => card('K', 34, 32, 172, 190, 34) + card('R', 78, 14, 84, 40, 18) + dot('p', 120, 34, 6) + [92, 136, 180].map((y, i) => (i < 2 ? ball('R', 72, y, 16) + tick('p', 72, y, 7, 5.5) : `<circle cx="72" cy="${y}" r="13" fill="none" stroke="d" stroke-width="5" ${faint}/>`) + line('d', 9, `M106 ${y}h${[64, 46, 56][i]}`, i < 2 ? '' : faint)).join(''),
  // the group discussion, and one of them is speaking
  megaphone: () => bust('R', 58, 194, 0.72) + bust('R', 182, 194, 0.72) + bust('K', 120, 214, 0.98) + line('r', 9, 'M120 24v18M84 36l9 14M156 36l-9 14'),
  // where they work
  briefcase: () => card('R', 116, 84, 104, 134, 24) + card('K', 22, 20, 122, 198, 28) + [54, 88, 122].flatMap((y) => [52, 83, 114].map((x, i) => `<rect x="${x - 8}" y="${y - 10}" width="16" height="20" rx="6" fill="${(y + i) % 3 === 1 ? 'r' : 'd'}"/>`)).join('') + card('R', 64, 160, 38, 58, 14) + [118, 152, 186].map((y) => `<rect x="164" y="${y - 6}" width="34" height="12" rx="6" fill="p"/>`).join(''),
  chart: () => card('K', 16, 154, 44, 66, 18) + card('K', 70, 118, 44, 102, 18) + card('K', 124, 86, 44, 134, 18) + card('R', 178, 44, 46, 176, 18) + line('r', 10, 'M26 118q46-8 90-70') + line('r', 10, 'M88 44l30 2l0 30') + `<path d="${star(201, 78, 13)}" fill="p"/>`,
  calendar: () => card('K', 20, 34, 200, 186, 36) + shape('R', 'M56 34h128q36 0 36 36v18H20V70q0-36 36-36Z') + `<path d="M74 22v28M166 22v28" stroke="#2a0d13" stroke-width="14" stroke-linecap="round"/>` + [120, 152, 184].flatMap((y, j) => [58, 99, 141, 182].map((x, i) => (i === 2 && j === 1 ? '' : dot('d', x, y, 8, j * 4 + i < 6 ? '' : faint)))).join('') + ball('R', 141, 152, 20) + tick('p', 141, 152, 8, 6),
  // revision: flashcards, to go over once more
  clock: () => card('R', 74, 22, 132, 172, 30, 13) + card('K', 34, 42, 138, 176, 32, -5) + line('d', 13, 'M137 118a37 37 0 1 0 3 24') + `<path d="M146 92l1 33l-32-5Z" fill="d" stroke="d" stroke-width="7" stroke-linejoin="round"/>`,
  // the offer letter, on its way out of the envelope
  trophy: () => card('R', 46, 18, 148, 150, 26) + `<path d="${star(120, 58, 22)}" fill="p"/>` + line('p', 8, 'M84 94h72') + shape('K', 'M18 112q0-14 12-7l76 46q14 8 28 0l76-46q12-7 12 7v78q0 32-32 32H50q-32 0-32-32Z') + line('d', 6, 'M44 196l38-30M196 196l-38-30', faint),
  question: () => `<path d="M70 82q2-54 52-54t52 50q0 28-30 44q-22 12-22 34" fill="none" stroke="url(#Q)" stroke-width="36" stroke-linecap="round"/>` + ball('K', 122, 204, 21),
  // whoever is on the other end of the call
  figure: () => shape('K', 'M18 214v-8q0-64 72-70h60q72 6 72 70v8q0 14-14 14H32q-14 0-14-14Z') + shape('R', 'M86 136h68l-22 34q-12 14-24 0Z') + ball('K', 120, 76, 50) + line('r', 11, 'M66 80a54 54 0 0 1 108 0') + card('R', 54, 66, 24, 42, 12) + card('R', 162, 66, 24, 42, 12) + line('r', 7, 'M174 106q-4 20-34 20') + dot('r', 138, 126, 7),
  // ---- what people type
  ball: () => ball('R', 120, 120, 92),
  magnifier: () => `<path d="M164 164l42 42" stroke="#2a0d13" stroke-width="32" stroke-linecap="round"/>` + ball('K', 104, 104, 84) + ball('R', 104, 104, 58) + line('p', 10, 'M72 98a34 34 0 0 1 28-28') + `<path d="${star(124, 124, 15)}" fill="p"/>`,
  pin: () => `<ellipse cx="120" cy="214" rx="52" ry="12" fill="#2a0d13" opacity=".3"/>` + shape('R', 'M120 212C70 160 44 128 44 94a76 76 0 0 1 152 0c0 34-26 66-76 118Z') + ball('K', 120, 94, 36) + dot('d', 120, 94, 12),
  coin: () => ball('R', 146, 134, 76) + ball('K', 100, 112, 84) + `<circle cx="100" cy="112" r="62" fill="none" stroke="r" stroke-width="6"/>` + line('d', 11, 'M76 84h48M76 104h48M80 84h12q24 0 24 20t-24 20h-12l34 28'),
  heart: () => shape('R', 'M120 206C52 158 22 126 22 84c0-34 26-58 54-58 20 0 36 10 44 28 8-18 24-28 44-28 28 0 54 24 54 58 0 42-30 74-98 122Z') + line('p', 11, 'M52 84q2-24 24-28') + ball('K', 184, 182, 32) + line('d', 9, 'M184 167v30M169 182h30'),
  shield: () => shape('K', 'M120 14q44 26 88 28v66q0 74-88 116q-88-42-88-116V42q44-2 88-28Z') + shape('R', 'M120 48q28 16 56 19v44q0 48-56 78q-56-30-56-78V67q28-3 56-19Z') + tick('p', 122, 122, 26, 14),
  brush: () => shape('K', 'M196 18q16-8 22 4q4 10-4 20l-78 92l-30-28l78-84q6-6 12-4Z') + shape('R', 'M100 118q32 4 32 36q-4 62-108 56q30-14 28-46q4-46 48-46Z') + line('p', 9, 'M76 146q-10 8-10 24'),
  rocket: () => shape('R', 'M72 130q-42 12-46 66l46-16ZM168 130q42 12 46 66l-46-16Z') + shape('R', 'M96 184h48q2 26-24 46q-26-20-24-46Z') + shape('K', 'M120 8q54 46 54 116q0 34-14 66H80q-14-32-14-66Q66 54 120 8Z') + ball('R', 120, 98, 26) + dot('p', 120, 98, 11) + line('d', 8, 'M100 158h40', faint),
  wrench: () => card('R', 96, 24, 34, 192, 16, -45) + shape('K', 'M152 24q-46 6-52 48q-2 14 2 26L26 174q-14 16 0 32q18 16 34 0l74-76q50 12 74-24q14-24 6-48l-34 32l-32-6l-6-32Z') + dot('r', 46, 190, 9),
  music: () => shape('R', 'M86 46q0-12 12-15l88-20q16-3 16 13v44L86 94Z') + `<path d="M94 70v116M194 48v112" stroke="#2a0d13" stroke-width="16" stroke-linecap="round"/>` + ball('K', 66, 188, 36) + ball('K', 166, 164, 36) + line('r', 8, 'M48 186q2-14 14-16M148 162q2-14 14-16'),
  camera: () => card('R', 74, 30, 92, 60, 22) + card('K', 14, 58, 212, 150, 38) + ball('R', 120, 134, 52) + ball('K', 120, 134, 33) + line('d', 8, 'M104 130q3-14 16-15') + dot('d', 192, 90, 9) + dot('r', 48, 90, 9),
  chef: () => shape('R', 'M62 132q-44-4-44-46q2-42 46-42q16-30 56-30t56 30q44 0 46 42q0 42-44 46Z') + line('p', 8, 'M92 74v34M148 74v34M120 66v42') + shape('K', 'M58 120q62-14 124 0v78q0 22-22 22H80q-22 0-22-22Z') + line('d', 9, 'M84 188h72', faint),
  scales: () => `<path d="M120 36v160M44 62h152" stroke="#2a0d13" stroke-width="14" stroke-linecap="round"/>` + line('r', 6, 'M50 64L22 136M50 64l28 72M190 64l-28 72M190 64l28 72') + shape('R', 'M12 132h76q0 38-38 38t-38-38Z') + shape('R', 'M152 132h76q0 38-38 38t-38-38Z') + ball('K', 120, 36, 22) + card('K', 66, 192, 108, 28, 14),
  cup: () => `<path d="M168 96h18q32 0 32 30t-32 32h-18" fill="none" stroke="r" stroke-width="16"/>` + shape('K', 'M28 82h150v74q0 56-56 56H84q-56 0-56-56Z') + line('r', 10, 'M74 56q-12-14 0-26q8-8 0-18M116 56q-12-14 0-26q8-8 0-18') + `<path d="M103 178c-24-16-34-26-34-40 0-22 26-24 34-8 8-16 34-14 34 8 0 14-10 24-34 40Z" fill="r"/>`,
  house: () => card('K', 42, 92, 156, 128, 26) + shape('R', 'M106 22q14-12 28 0l84 72q12 12-4 20H26q-16-8-4-20Z') + card('R', 98, 142, 44, 78, 20) + dot('p', 128, 184, 5) + dot('p', 120, 74, 13),
  plane: () => shape('K', 'M20 116q-14-8 2-16L204 22q18-6 12 14l-54 172q-6 16-18 4l-42-46Z') + shape('R', 'M102 166L214 26L70 146v54q2 14 12 4Z') + line('p', 6, 'M96 150l58-60', faint),
  mail: () => card('K', 14, 42, 212, 158, 34) + shape('R', 'M30 48q90-12 180 0q14 6 2 20l-74 62q-18 14-36 0L28 68q-12-14 2-20Z') + ball('R', 204, 50, 24) + dot('p', 204, 50, 8),
  flask: () => shape('K', 'M88 30h64v62l56 90q20 40-22 40H54q-42 0-22-40l56-90Z') + shape('R', 'M72 140q24-14 48 0t48 0l24 40q12 26-14 26H62q-26 0-14-26Z') + dot('p', 94, 174, 9) + dot('p', 134, 184, 6) + dot('p', 146, 162, 5) + card('R', 76, 14, 88, 28, 14),
  key: () => `<path d="M104 136L204 36M176 64l26 26M150 90l22 22" stroke="#2a0d13" stroke-width="24" stroke-linecap="round"/>` + ball('R', 80, 160, 62) + ball('K', 74, 166, 27) + line('p', 9, 'M42 146q8-20 26-26'),
  tick: () => ball('R', 134, 130, 88) + ball('K', 108, 112, 92) + tick('d', 108, 114, 42, 20),
  star: () => shape('R', 'M120 16q8 0 12 10l22 48l54 6q18 4 6 18l-40 38l12 54q2 18-14 10l-52-28l-52 28q-16 8-14-10l12-54l-40-38q-12-14 6-18l54-6l22-48q4-10 12-10Z') + line('p', 10, 'M92 98l20-4l8-20') + `<path d="${star(200, 188, 26)}" fill="#2a0d13"/>`,
  dumbbell: () => `<path d="M60 120h120" stroke="#2a0d13" stroke-width="22"/>` + card('R', 10, 82, 34, 76, 15) + card('R', 196, 82, 34, 76, 15) + card('K', 36, 52, 42, 136, 19) + card('K', 162, 52, 42, 136, 19) + line('d', 7, 'M57 80v36M183 80v36', faint),
  cloud: () => ball('R', 168, 78, 50) + shape('K', 'M64 196q-50-2-50-46q2-40 42-44q10-50 60-50q48 0 60 46q50 0 52 46q-2 46-50 48Z') + line('r', 13, 'M120 172v-52M96 142l24-24l24 24'),
  headset: () => `<path d="M42 132v-14a78 78 0 0 1 156 0v14" fill="none" stroke="#2a0d13" stroke-width="20"/>` + line('r', 9, 'M194 176q-4 34-52 36') + card('R', 18, 116, 52, 76, 24) + card('R', 170, 116, 52, 76, 24) + ball('K', 130, 212, 17) + line('p', 8, 'M36 140v26M188 140v26'),
  nib: () => shape('K', 'M120 14q62 62 62 104q0 32-26 62H84q-26-30-26-62Q58 76 120 14Z') + line('r', 9, 'M120 40v68') + ball('R', 120, 122, 18) + card('R', 74, 184, 92, 38, 15) + line('p', 7, 'M94 203h52', faint),
  phone: () => card('R', 88, 34, 116, 184, 30, 10) + card('K', 40, 16, 118, 206, 32) + card('R', 54, 44, 90, 106, 18) + dot('p', 99, 84, 16) + `<path d="M72 128q6-22 27-22t27 22Z" fill="p"/>` + ball('R', 99, 184, 20) + line('p', 7, 'M90 188q9-9 18 0'),
  whistle: () => card('R', 100, 62, 126, 50, 18) + ball('K', 88, 138, 76) + card('K', 88, 62, 74, 56, 14) + ball('R', 88, 138, 38) + dot('p', 88, 138, 13) + line('r', 10, 'M64 34l-10-20M100 28v-22M32 50L14 38'),
  bell: () => ball('R', 120, 198, 24) + ball('R', 120, 30, 18) + shape('K', 'M120 32q66 4 66 76q0 40 24 62q12 20-10 20H40q-22 0-10-20q24-22 24-62q0-72 66-76Z') + line('d', 9, 'M82 104q2-34 28-42', faint) + ball('R', 188, 58, 28) + dot('p', 188, 58, 9),
  football: () => ball('K', 120, 120, 100) + shape('R', 'M120 80l40 29l-15 47H95L80 109Z') + line('d', 7, 'M120 80V40M160 109l36-14M145 156l24 32M95 156l-24 32M80 109L44 95') + line('d', 7, 'M88 28l32 12l32-12M206 72l-10 23l22 26M190 190l-21-2l-12 26M50 190l21-2l12 26M34 72l10 23l-22 26', faint),
  bed: () => card('K', 14, 44, 24, 164, 12) + card('K', 202, 116, 24, 92, 12) + card('R', 44, 92, 60, 44, 18) + shape('R', 'M92 108h90q32 0 32 34v20H92Z') + card('K', 18, 140, 204, 44, 16) + line('r', 9, 'M124 56h26l-26 28h26M170 26h20l-20 22h20'),
};

/** Any other sign or emoji, printed in the same two inks. */
const glyph = (sign: string) => `<filter id="ink" color-interpolation-filters="sRGB"><feColorMatrix values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues=".11 .55 .96 1 1"/><feFuncG type="table" tableValues=".03 .1 .32 .62 .95"/><feFuncB type="table" tableValues=".05 .15 .33 .6 .94"/></feComponentTransfer></filter>
  <text x="120" y="126" font-size="${186 / Math.max(1, [...new Intl.Segmenter().segment(sign)].length * 0.8)}" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="#2a0d13" filter="url(#ink)">${sign.replace(/[<&]/g, (c) => `&#${c.charCodeAt(0)};`)}</text>`;

/** One of them as an SVG, for where it stands: by its name, or a sign. */
export function drawing(name: string, on: On) {
  const c = PAINT[on], ramp = (id: string, [a, b]: string[]) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; made = 0;
  const art = (DRAWINGS[name] ?? (() => glyph(name)))().replace(/(fill|stroke)="([rpd])"/g, (_, what: string, k: 'r' | 'p' | 'd') => `${what}="${c[k]}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 240 240"><defs>${ramp('R', c.R)}${ramp('K', c.K)}${ramp('P', c.P)}
    <linearGradient id="Q" gradientUnits="userSpaceOnUse" x1="60" y1="20" x2="180" y2="170"><stop stop-color="${c.R[0]}"/><stop offset="1" stop-color="${c.R[1]}"/></linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${art}</svg>`;
}
