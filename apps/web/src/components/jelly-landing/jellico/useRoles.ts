// Who he is just now, and who each piece of him is.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { PARADE, roleFor, type Role } from '../content/roles';
import { BRAND } from '@/lib/site';
import { CORE, type Stage } from '../jelly/engine';
import { moldFor } from '../jelly/molds';
import { still } from '../lib/dom';
import type { Reel } from './reel';
import { useVariant } from '../content/variant';
import type { Hands } from './useStage';

/** A piece of him that was pulled off by hand. */
export interface Piece { id: string; role: Role }
export const HIMSELF: Role = { word: BRAND, mold: 'ball', flavour: 'strawberry' };

/** Seconds he stays somebody before he tries on somebody else. */
export const STAY = 2.6;

export interface Roles {
  role: Role;
  pieces: Piece[];
  /** The piece that what you type goes to. Nobody picked means him. */
  picked: string | null;
  typed: string; setTyped(text: string): void;
  /** How much of playing with pieces has been found out: nothing, pulling one off, changing it. */
  taught: number;
  /** He tries things on by himself. */
  auto: boolean; setAuto(on: boolean): void;
  /** Turn him, or one of his pieces, into somebody. */
  be(role: Role, who?: string | null): void;
  next(who?: string | null): void;
  /** Call all the pieces home. */
  together(): Promise<void>;
  hands: Hands;
}

export function useRoles(stage: RefObject<Stage | null>, reel: Reel, open: boolean, scene: string): Roles {
  const { calm, face, called } = useVariant();
  const [role, setRole] = useState(face ? PARADE[0] : HIMSELF), [pieces, setPieces] = useState<Piece[]>([]), [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState(''), [taught, setTaught] = useState(0), [auto, setAuto] = useState(() => !still());
  const turn = useRef(-1), now = useRef(role); now.current = role;

  const be = useCallback((r: Role, who: string | null = null) => {
    if (!who) { setRole(r); reel.word = called(r); const i = PARADE.indexOf(r); if (i >= 0) turn.current = i; return; }
    setTaught(2); void stage.current?.become(who, moldFor(r.mold), r.flavour); setPieces((p) => p.map((x) => (x.id === who ? { ...x, role: r } : x)));
  }, [stage, reel, called]);
  const next = useCallback((who: string | null = null) => {
    if (face) return reel.go(1); // on to his next thought
    turn.current = (turn.current + 1) % PARADE.length; be(PARADE[turn.current], who);
  }, [be, face, reel]);
  const together = useCallback(async () => { setPicked(null); setTyped(''); await stage.current?.gather(); setPieces([]); }, [stage]);

  const stay = calm ? STAY * 2 : STAY;
  // at the top he tries things on by himself, unless somebody is typing or playing with him
  useEffect(() => {
    reel.turning = face && auto && !typed;
    if (face || !auto || !open || typed || pieces.length || scene !== 'be') return;
    let t = 0; const go = () => { const s = stage.current; if (s && !document.hidden && s.idleFor > 3.5) next(); t = window.setTimeout(go, stay * 1000); };
    t = window.setTimeout(go, turn.current < 0 ? 1800 : stay * 600);
    return () => clearTimeout(t);
  }, [stage, reel, face, auto, open, typed, pieces.length, scene, next, stay]);

  // in the row, and on the student's mind, he has to be one of them, and whoever comes to the middle is him
  useEffect(() => {
    if (scene !== 'who' && !(face && scene === 'be')) return;
    const r = PARADE.includes(now.current) ? now.current : PARADE.find((p) => p.mold === now.current.mold) ?? PARADE[Math.max(turn.current, 0)];
    if (r !== now.current) { setTyped(''); be(r); }
    if (!reel.kept) reel.start(r); else if (typed) reel.dress(stage.current!, r); else if (PARADE[reel.front] !== r) be(PARADE[reel.front]);
    reel.word = called(r); reel.called = called; reel.onTurn = be;
  }, [reel, scene, be, face, called]);

  // and he becomes what is typed, as it is typed
  useEffect(() => {
    if (!typed.trim()) return;
    const t = setTimeout(() => { const r = roleFor(typed, now.current.flavour); if (r) be(r, picked); }, 420);
    return () => clearTimeout(t);
  }, [typed, be]); // not when another piece is picked: that must not retype the last word onto it

  // pieces stay where they were pulled off, so leaving means calling them home
  useEffect(() => { if (scene !== 'be' && pieces.length) void together(); }, [scene]);

  const hands: Hands = {
    tap(id) {
      const s = stage.current; if (!s || !open) return;
      s.hopUp(id);
      if (id.startsWith('t')) return; // somebody from the team, hard at work
      if (face && scene === 'be') { setTyped(''); reel.go(id === CORE ? 1 : Number(id.replace('row', ''))); return; }
      if (id === CORE) { if (!picked && scene === 'be') { setTyped(''); next(); } setPicked(null); } else if (picked === id) { setTyped(''); next(id); } else { setPicked(id); setTyped(''); }
    },
    pinch(id) { setPieces((p) => [...p, { id, role: now.current }]); setPicked(id); setTyped(''); setTaught((n) => Math.max(n, 1)); },
    returned(id) { void stage.current?.absorb(id).then(() => { setPieces((p) => p.filter((x) => x.id !== id)); setPicked((k) => (k === id ? null : k)); setTyped(''); }); },
  };
  return { role, pieces, picked, typed, setTyped, taught, auto, setAuto, be, next, together, hands };
}
