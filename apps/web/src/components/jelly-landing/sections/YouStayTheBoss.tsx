import { useRef, useState } from 'react';
import { ButtonGlass, Goo } from '../components/Goo';
import { VOWS, WISHES } from '../content/story';
import { useVariant } from '../content/variant';
import { useJellico } from '../jellico/useJellico';
import { CORE } from '../jelly/engine';
import { moldFor } from '../jelly/molds';

/** How he behaves. He asks before he does anything big, and you can try saying yes or no to him. */
export function YouStayTheBoss() {
  const { bossTitle, face } = useVariant();
  const { stage } = useJellico(), [turn, setTurn] = useState(0), [said, setSaid] = useState<'yes' | 'no' | null>(null);
  const first = useRef<HTMLButtonElement>(null), wish = WISHES[turn % WISHES.length];

  const answer = (a: 'yes' | 'no') => {
    const s = stage.current; setSaid(a); first.current?.focus({ preventScroll: true }); // the other button is about to go
    const shape = face && wish[a][2] === 'clock' ? 'calendar' : wish[a][2]; // among the solid things the clock is a pair of flashcards
    void s?.become(CORE, moldFor(shape)); if (a === 'yes') s?.cheer(); else s?.hopUp();
  };
  const more = () => { setSaid(null); setTurn(turn + 1); void stage.current?.become(CORE, moldFor('ball')); };

  return (
    <section className="boss" id="boss" data-stop="boss">
      <div className="room">
        <i className="spot" />
        <div className="wish">
          <Goo most={38} />
          <p aria-live="polite" key={`${turn}${said}`}>{said ? wish[said][1] : wish.ask}</p>
          <div>
            <button ref={first} className="fat" onClick={() => (said ? more() : answer('yes'))}><ButtonGlass tinted />{said ? 'What else?' : wish.yes[0]}</button>
            {!said && <button className="fat quiet" onClick={() => answer('no')}><ButtonGlass />{wish.no[0]}</button>}
          </div>
        </div>
      </div>
      <div className="vows">
        <h2>{bossTitle}</h2>
        <ul>{VOWS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ul>
      </div>
    </section>
  );
}
