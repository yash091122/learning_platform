// Who is out there with him: the others in the row or on the student's mind, one for every course, his team on the big job, or nobody. One company has to be home
// before the next can set out, and scrolling away half way calls them back.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { SHELF, shelfId } from '../content/shelf';
import { TEAM } from '../content/story';
import type { Stage } from '../jelly/engine';
import { moldFor } from '../jelly/molds';
import type { Reel } from './reel';

export type Company = 'row' | 'mind' | 'courses' | 'team' | null;

const cases = () => SHELF.map(({ role }, i) => ({ id: shelfId(i), mold: moldFor(role.mold), flavour: role.flavour })).slice(1);

/** The student's thoughts and the row are the same icons: they drop from one place to the other. */
const same = (reel: Reel, a: Company, b: Company) => reel.brainy && a !== b && [a, b].every((c) => c === 'row' || c === 'mind');

export function useCompany(stage: RefObject<Stage | null>, reel: Reel, want: Company) {
  const [out, setOut] = useState<Company>(null), [whole, setWhole] = useState(true);
  const state = useRef<{ want: Company; is: Company; going: Company; busy: boolean }>({ want: null, is: null, going: null, busy: false });

  useEffect(() => {
    const t = state.current; t.want = want;
    if (want !== 'row') reel.rest();
    if (t.going && t.going !== want && !same(reel, t.going, want)) stage.current?.halt(); // called back half way
    void (async () => {
      if (t.busy) return; t.busy = true;
      try {
        while (t.want !== t.is) {
          const s = stage.current; if (!s) break;
          if (same(reel, t.is, t.want)) { t.is = t.want; setOut(t.want); continue; }
          if (reel.brainy && ((t.is === 'row' && t.want === 'courses') || (t.is === 'courses' && t.want === 'row'))) { // the same icons fly on, down into the cards or up into the row
            const go = t.want; setOut(go); reel.hold(); reel.kept = false; if (go === 'row') { reel.arrive(); reel.moved = performance.now(); }
            await s.flow(go === 'row' ? reel.others() : cases()); reel.free(go === 'row'); t.is = go; continue;
          }
          if (t.is || s.helpers) {
            reel.kept = false;
            const was = t.is; setOut(null); reel.hold(); await s.gather(); t.is = null;
            if (s.helpers) await new Promise(requestAnimationFrame); // another piece came off him meanwhile
            if (was === 'team') { setWhole(true); if (!t.want) s.cheer(); }
          } else if (t.want === 'team') {
            t.going = 'team'; setOut('team'); setWhole(false);
            await s.split(TEAM.map(({ id, role }) => ({ id, mold: moldFor(role.mold), flavour: role.flavour })), 0.74, reel.brainy ? 'sky' : undefined);
            t.is = 'team'; t.going = null;
            if (t.want === 'team') for (const m of TEAM) s.work(m.id, true);
          } else {
            const go = t.want!; t.going = go; setOut(go); reel.hold(); if (go !== 'courses') reel.arrive();
            try { await s.split(go === 'courses' ? cases() : reel.others(go === 'mind'), 1, !reel.brainy ? undefined : go === 'mind' ? 'brain' : 'sky'); } finally { reel.free(t.want === go && go !== 'courses'); }
            t.is = go; t.going = null;
          }
        }
      } finally { t.busy = false; reel.free(false); }
    })();
  }, [stage, reel, want]);

  return { out, whole };
}
