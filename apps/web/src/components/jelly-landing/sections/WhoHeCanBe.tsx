import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ButtonGlass } from '../components/Goo';
import { PARADE } from '../content/roles';
import { useVariant } from '../content/variant';
import { useJellico } from '../jellico/useJellico';
import { STAY } from '../jellico/useRoles';
import { useSwipe } from '../jellico/useSwipe';

/** Everybody he can be, in a row to swipe through. The figures are drawn by the stage; each button here lies on one of them. */
export function WhoHeCanBe() {
  const { stage, reel, scene, out, role, auto, broken, be } = useJellico();
  const row = useRef<HTMLUListElement>(null), rested = useRef(true), [used, setUsed] = useState(false), takeOver = useCallback(() => setUsed(true), []);
  const told = role.does ? role : PARADE[0], at = PARADE.indexOf(told);
  const { calm, face, who, whoTitle, called } = useVariant(), line = who(told);

  useSwipe(row, reel, takeOver);
  useEffect(() => { reel.list = row.current; return () => { reel.list = null; }; }, [reel]);

  // it moves on by itself until somebody takes over
  useEffect(() => {
    if (!auto || used || scene !== 'who' || out !== 'row') return;
    const t = setInterval(() => { if (!document.hidden && rested.current) reel.go(1); }, STAY * 1000);
    return () => clearInterval(t);
  }, [reel, auto, used, scene, out, at]);

  // whoever steps through it with the keyboard goes along
  useEffect(() => { const el = row.current!; if (el.contains(document.activeElement)) el.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true }); }, [at]);
  const keys = (e: KeyboardEvent) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); turn(by); } };
  const turn = (by: number) => { takeOver(); if (broken) be(PARADE.at((at + by) % PARADE.length)!); else reel.go(by); };

  return (
    <section className="who" id="who" data-stop="who">
      <h2>{whoTitle}</h2>
      <div className="reel" role="group" aria-roledescription="carousel" aria-label={calm || face ? 'What we cover' : 'Everybody he can be'} onKeyDown={keys} onPointerEnter={() => { rested.current = false; }} onPointerLeave={() => { rested.current = true; }}>
        <div className="room"><i className="wall" /><i className="spot" /></div>
        <ul ref={row} className={out === 'row' ? 'out' : undefined} data-clear>
          {PARADE.map((r, i) => (
            <li key={r.word}>
              <button tabIndex={i === at ? 0 : -1} aria-current={i === at || undefined} onClick={() => { takeOver(); if (broken) be(r); else if (i === at) stage.current?.hopUp(); else reel.goTo(i); }}><span>{called(r)}</span></button>
            </li>
          ))}
        </ul>
      </div>
      <div className="told">
        <button className="arrow" aria-label="The one before" onClick={() => turn(-1)}><ButtonGlass /><svg viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6" /></svg></button>
        <p className="does" key={told.word} aria-live={auto && !used ? 'off' : 'polite'}>{line.before}<b>{line.name}</b>{line.after}</p>
        <button className="arrow" aria-label="The next one" onClick={() => turn(1)}><ButtonGlass /><svg viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6" /></svg></button>
      </div>
      {calm ? <p className="more"><Link href="/courses">See all courses</Link></p> : <p className="more">{broken ? (face ? 'Pick one' : 'Pick somebody') : face ? 'See more' : 'Swipe to swap'}, or <a href="#be" onClick={() => setTimeout(() => document.getElementById('role')?.focus({ preventScroll: true }), 900)}>type your own</a>.</p>}
    </section>
  );
}
