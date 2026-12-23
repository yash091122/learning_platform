import { Goo } from '../components/Goo';
import { DAY } from '../content/story';
import { useVariant } from '../content/variant';

/** One day in four jobs: what is asked, what he turns into for it, and what comes back. He crosses from side to side on the way down. */
export function HisDay() {
  const { dayTitle, daySub, dayHead, dayDoes } = useVariant();
  return (
    <section className="day" id="day">
      <div className="say">
        <h2>{dayTitle}</h2>
        <p className="sub">{daySub}</p>
      </div>
      {DAY.map(({ stop, hour, role, ask, does, gets }) => (
        <article key={stop} className="row" data-stop={stop}>
          <div className="room"><i className="wall" /><i className="spot" /></div>
          <div className="talk">
            <p className="said"><Goo dark most={40} /><span className="hidden">{hour}. You say: </span>{ask}</p>
            <h3>{dayHead(role, hour)}</h3>
            <p>{dayDoes(does)}</p>
            <p><b>You get</b> {gets}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
