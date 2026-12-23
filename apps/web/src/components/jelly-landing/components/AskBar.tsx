import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useVariant } from '../content/variant';
import { PARADE } from '../content/roles';
import { HIMSELF } from '../jellico/useRoles';
import { useJellico } from '../jellico/useJellico';
import { CORE } from '../jelly/engine';
import { ButtonGlass, Goo } from './Goo';

/** Say what you want to crack, or let him pick. Once a piece of him is picked, it goes to that piece. */
export function AskBar() {
  const { stage, broken, role, pieces, picked, taught, typed, setTyped, next, together } = useJellico();
  const { calm } = useVariant(), router = useRouter(), want = typed.trim();
  const about = pieces.find((p) => p.id === picked)?.role ?? (role === HIMSELF ? PARADE[0] : role);
  const hint = broken ? '' : taught === 0 ? 'Pull hard and a piece comes off.' : taught === 1 && pieces.length ? 'Change this one, or drop it back on him.' : '';
  return (
    <div className="press">
      <p className="hint">{calm ? <>Not sure yet? <Link className="address" href="/demo">Join a free demo class</Link></> : hint}</p>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); if (calm) router.push(want ? `/courses?q=${encodeURIComponent(want)}` : '/courses'); else stage.current?.hopUp(picked ?? CORE); }}>
        <Goo dark />
        <div className="line">
          <label htmlFor="role">{picked ? 'Make this one' : 'Prep me for'}</label>
          <input id="role" value={typed} placeholder={about.word} maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"
            onChange={(e) => { setTyped(e.target.value); stage.current?.tick(); }} onFocus={() => stage.current?.attend(true)} onBlur={() => stage.current?.attend(false)} />
        </div>
        {pieces.length > 0 && <button type="button" className="fat quiet" onClick={() => void together()}><ButtonGlass />Merge</button>}
        {calm ? <button type="submit" className="fat">Find batches</button>
          : <button type="button" className="fat" onClick={() => { setTyped(''); next(picked); }}><ButtonGlass tinted />Swap</button>}
      </form>
    </div>
  );
}
