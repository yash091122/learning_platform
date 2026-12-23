import { STATS } from '@/lib/catalog';
import { AskBar } from '../components/AskBar';
import { Knobs } from '../components/Knobs';
import { BRAND } from '../content/story';
import { useJellico } from '../jellico/useJellico';

export function Hero() {
  const { broken } = useJellico();
  return (
    <section className="hero" id="be" data-stop="be">
      <div className="say">
        <h1>What do you want to crack?</h1>
        <p className="sub">{BRAND} turns into whatever your placement prep needs next. Live tutors who’ve done the hiring, on fixed days, in small batches.</p>
        {broken && <p>This browser can’t draw the jelly. It needs WebGL 2, which any recent Chrome, Edge, Safari or Firefox has.</p>}
      </div>
      <div className="room"><i className="wall" /><i className="spot" /></div>
      <AskBar />
      <p className="credit">★ {STATS.avgRating} rating <span>{STATS.students.toLocaleString('en-IN')}+ students</span></p>
      <Knobs />
    </section>
  );
}
