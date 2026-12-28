/* What the two bubbles on a course's cover say, by catalog slug. Its pictures are `public/courses/{slug}-student.webp` and `-object.webp`. */
export const COVERS: Record<string, [label: string, hook: string]> = {
  "dsa-placement-sprint": ["DSA", "Crack the coding round"],
  "quant-and-reasoning": ["Aptitude", "Numbers made simple"],
  "system-design-for-freshers": ["System design", "Think like a senior"],
  "hr-and-behavioral-lab": ["Interviews", "Speak with confidence"],
  "core-cs-crash-course": ["Core CS", "OS, DBMS, networks"],
  "resume-that-gets-shortlisted": ["Resume", "One page that works"],
  "product-company-interview-prep": ["Big tech", "Round by round"],
  "dsa-from-zero": ["Hello, DSA!", "Start from scratch"],
  "sql-for-interviews": ["SQL", "Ask data anything"],
  "group-discussion-bootcamp": ["Speak up!", "Own the discussion"],
  "advanced-dp-and-graphs": ["DP & graphs", "Solve the hard ones"],
  "data-interpretation-drills": ["Data", "Read any chart"],
  "low-level-design-basics": ["LLD", "Design clean classes"],
  "campus-placement-starter": ["Campus", "Get placement ready"],
};
