import { useState } from 'react';
import { Goo } from '../components/Goo';
import { QUESTIONS } from '../content/story';
import { useVariant } from '../content/variant';

/** One answer is open at a time. He stands in for the question mark. */
export function Questions() {
  const { questionsTitle } = useVariant();
  const [on, setOn] = useState<number | null>(0);
  return (
    <section className="questions" id="questions" data-stop="questions">
      <h2>{questionsTitle}</h2>
      <div className="room"><i className="wall" /><i className="spot" /></div>
      <div className="answers">
        {QUESTIONS.map(([question, answer], i) => (
          <div key={question} className={on === i ? 'answer on' : 'answer'}>
            <Goo most={34} />
            <h3><button id={`q${i}`} aria-expanded={on === i} aria-controls={`a${i}`} onClick={() => setOn(on === i ? null : i)}>{question}<i /></button></h3>
            <div id={`a${i}`} role="region" aria-labelledby={`q${i}`}><div><p>{answer}</p></div></div>
          </div>
        ))}
      </div>
    </section>
  );
}
