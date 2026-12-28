import { useEffect, useRef } from 'react';
import { PARADE } from '../content/roles';
import { useVariant } from '../content/variant';
import { useJellico } from '../jellico/useJellico';

/** What is on the student's mind. The stage draws the thoughts; each button here lies on one of them, with its name. */
export function Thoughts() {
  const { stage, reel, setTyped } = useJellico(), { called } = useVariant(), list = useRef<HTMLUListElement>(null);
  useEffect(() => { reel.thoughts = list.current; return () => { reel.thoughts = null; }; }, [reel]);
  return (
    <ul ref={list} className="thoughts" aria-label="What we can prepare you for" data-clear>
      {PARADE.map((r, i) => (
        <li key={r.word} style={{ visibility: 'hidden' }}>
          <button onClick={() => { setTyped(''); if (reel.front === i) stage.current?.hopUp(); else reel.goTo(i); }}><span>{called(r)}</span></button>
        </li>
      ))}
    </ul>
  );
}
