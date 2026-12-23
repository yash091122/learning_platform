import { useState } from 'react';
import { useJellico } from '../jellico/useJellico';
import { ButtonGlass } from './Goo';
import { sound } from '../jelly/sound';

/** Two small switches: whether he changes by himself, and whether he makes a noise. */
export function Knobs() {
  const { auto, setAuto } = useJellico(), [loud, setLoud] = useState(false);
  const turn = auto ? 'Hold still' : 'Carry on changing', noise = loud ? 'Turn sound off' : 'Turn sound on';
  return (
    <div className="knobs">
      <button onClick={() => setAuto(!auto)} aria-label={turn} title={turn}>
        <ButtonGlass />
        <svg viewBox="0 0 24 24"><path d={auto ? 'M8 6v12M16 6v12' : 'M8.5 6.2v11.6L18 12z'} /></svg>
      </button>
      <button onClick={() => { sound.set(!loud); setLoud(!loud); }} aria-label={noise} title={noise}>
        <ButtonGlass />
        <svg viewBox="0 0 24 24"><path d={`M4 9.8v4.4h3.4L12 18V6L7.4 9.8z${loud ? 'M15.4 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4' : 'M16 10l4 4M20 10l-4 4'}`} /></svg>
      </button>
    </div>
  );
}
