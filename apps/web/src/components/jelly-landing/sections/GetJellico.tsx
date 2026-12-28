import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ButtonGlass, Goo } from '../components/Goo';
import { PARADE } from '../content/roles';
import { batchesFor } from '../content/shelf';
import { useJellico } from '../jellico/useJellico';
import { HIMSELF } from '../jellico/useRoles';

/** The way in: say what you want to crack, and see the batches for it. */
export function GetJellico() {
  const { stage, role } = useJellico(), router = useRouter(), [want, setWant] = useState('');
  const eg = (role === HIMSELF ? PARADE[0] : role).word;
  const go = () => { stage.current?.cheer(); router.push(want.trim() ? `/courses?q=${encodeURIComponent(want.trim())}` : batchesFor(eg)); };
  return (
    <section className="get" id="get" data-stop="get">
      <div className="say">
        <h2>Start your prep.</h2>
        <p className="sub">Say what you want to crack, and see the live batches starting soon.</p>
      </div>
      <div className="room"><i className="wall" /><i className="spot" /></div>
      <div className="press">
        <p className="hint">Not sure yet? <Link className="address" href="/demo">Watch a free demo class</Link></p>
        <form className="ask" onSubmit={(e) => { e.preventDefault(); go(); }}>
          <Goo dark />
          <div className="line"><label htmlFor="want">I want to crack</label><input id="want" value={want} placeholder={eg} maxLength={60} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" onChange={(e) => { setWant(e.target.value); stage.current?.tick(); }} /></div>
          <button type="submit" className="fat"><ButtonGlass tinted />Find batches</button>
        </form>
      </div>
    </section>
  );
}
