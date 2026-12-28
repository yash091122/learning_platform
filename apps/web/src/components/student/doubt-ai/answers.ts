/* Canned answers, until the API gives them (Claude, server side, from the course notes, with a daily limit for each student). */

import { shortCourse } from "@/lib/student";
import type { AgentState } from "./agent";

/** `work` is what the agent is seen doing before it answers; "error" is a question it will not take. */
export type Answer = { work: AgentState; text: string; code?: string; source?: string };

const OFF_TOPIC = /\b(movie|cricket|ipl|politic|election|weather|joke|song|girlfriend|boyfriend|bitcoin|crypto|write my|do my homework|essay)\b/i;
export function answerFor(q: string, courseId: string): Answer {
  const s = q.toLowerCase();
  if (OFF_TOPIC.test(s)) return { work: "error", text: "I can only help with your course topics, like DSA, aptitude, system design and interviews. Try asking about something from your classes." };
  if (/lca|ancestor/.test(s))
    return {
      work: "review",
      text: "The lowest common ancestor is the deepest node that has both p and q below it. Walk down from the root. If both nodes are on the left, go left; if both are on the right, go right. The first node where they split is the answer. In a plain binary tree, recurse into both sides and return the node where both sides found something.",
      code: "TreeNode* lca(TreeNode* root, TreeNode* p, TreeNode* q) {\n  if (!root || root == p || root == q) return root;\n  auto l = lca(root->left, p, q);\n  auto r = lca(root->right, p, q);\n  return l && r ? root : (l ? l : r);\n}",
      source: "LCA notes and dry runs · Class 19",
    };
  if (/window|subarray|substring/.test(s))
    return {
      work: "review",
      text: "Use a sliding window when the answer is a contiguous part of the array. Grow the right end, and shrink the left end while the window breaks the rule. Each element enters and leaves once, so it is O(n).",
      code: "int longest(string s) {\n  unordered_map<char,int> seen; int best = 0;\n  for (int l = 0, r = 0; r < s.size(); r++) {\n    if (seen.count(s[r])) l = max(l, seen[s[r]] + 1);\n    seen[s[r]] = r; best = max(best, r - l + 1);\n  }\n  return best;\n}",
      source: "Sliding window · Class 02",
    };
  if (/percent|ratio|work|speed|interest/.test(s))
    return { work: "analyse", text: "For successive changes of a% and b%, the net change is a + b + ab/100. So +20% then −20% gives 20 − 20 − 4 = −4%, a 4% fall. Use the same trick for discounts and population growth.", source: "Shortcut formulas · Time & work" };
  if (/cache|load balanc|database|scal/.test(s))
    return { work: "research", text: "Start from the read/write ratio. Read-heavy systems gain the most from a cache in front of the database. Use write-through when the cache must never be stale, and write-back when write speed matters more and you can accept a small risk of loss.", source: "Numbers every engineer should know" };
  return {
    work: "research",
    text: `Here is how I would think about it for ${shortCourse(courseId)}: break the question into the input, the output and the rule that links them. Try a tiny example by hand first, then look for the pattern your tutor showed in class. If you share the exact problem, I can walk through it step by step.`,
    source: "Your course notes",
  };
}
