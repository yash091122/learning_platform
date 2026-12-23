import { STATS } from '@/lib/catalog';
import { AskBar } from '../components/AskBar';
import { Knobs } from '../components/Knobs';
import { useVariant } from '../content/variant';

export function Hero() {
  const { heroSub } = useVariant();
  return (
    <section className="hero" id="be" data-stop="be">
      <div className="say">
        <h1>What do you want to crack?</h1>
        <p className="sub">{heroSub}</p>
      </div>
      <div className="room"><i className="wall" /><i className="spot" /></div>
      <AskBar />
      <p className="credit">★ {STATS.avgRating} rating <span>{STATS.students.toLocaleString('en-IN')}+ students</span></p>
      <Knobs />
    </section>
  );
}
