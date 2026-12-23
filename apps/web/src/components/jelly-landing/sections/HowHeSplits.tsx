import { Goo } from '../components/Goo';
import { JOB, JOB_DONE, STEPS, TEAM } from '../content/story';
import { useJellico } from '../jellico/useJellico';

/** The big job. The page stands still here while scrolling moves the story along. */
export function HowHeSplits() {
  const { step, whole } = useJellico();
  return (
    <section className="team" id="team" data-stop="team">
      <div className="hold">
        <div className="tale">
          <h2><span>Too much for one?</span> <span>He splits.</span></h2>
          <ol>{STEPS.map(([title, text], i) => <li key={title} className={i === step ? 'on' : undefined}><h3>{title}</h3><div><p>{text}</p></div></li>)}</ol>
        </div>
        <div className="room">
          <i className="spot" />{TEAM.map((m) => <i key={m.id} className="mate" />)}
          <p className={step === 0 ? 'bubble on' : 'bubble'} aria-hidden={step !== 0}><Goo dark />{JOB}</p>
          <p className={step === 2 && whole ? 'bubble his on' : 'bubble his'} aria-hidden={step !== 2}><Goo />{JOB_DONE}</p>
        </div>
      </div>
    </section>
  );
}
