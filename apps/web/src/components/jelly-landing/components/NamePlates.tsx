import { TEAM } from '../content/story';
import { useJellico } from '../jellico/useJellico';
import { MAX_HELPERS } from '../jelly/engine';

/** A name under every piece of him: the ones pulled off by hand, and the team on the big job. The stage moves them along. */
export function NamePlates() {
  const { stage, pieces, picked, tap, out } = useJellico();
  return (
    <>
      {pieces.map(({ id, role }) => (
        <button key={id} className="plate" ref={(el) => { stage.current?.tag(id, el); }} aria-pressed={picked === id} onClick={() => tap(id)}>
          <b key={role.word}>{role.word}</b>
        </button>
      ))}
      {out === 'team' && TEAM.map(({ id, role, doing }, i) => (
        <p key={id} className="plate mate" ref={(el) => { stage.current?.tag(id, el); }}>
          <b style={{ animationDelay: `${0.8 + i * 0.12}s` }}>{role.word}<span>{doing}</span></b>
        </p>
      ))}
      <p className="hidden" aria-live="polite">{pieces.length ? `${pieces.length} of ${MAX_HELPERS} pieces are out` : ''}</p>
    </>
  );
}
