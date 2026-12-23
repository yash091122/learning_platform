import Link from 'next/link';
import { upcomingBatches } from '@/lib/catalog';
import { dayPattern, istTime, rupees, shortDate } from '@/lib/site';

/** The next three batches with seats left. */
export function StartingSoon() {
  const soon = upcomingBatches(3);
  if (!soon.length) return null;
  return (
    <section className="plain" aria-labelledby="soon">
      <div className="top"><h2 id="soon">Batches starting soon</h2><Link href="/courses?sort=start">All start dates</Link></div>
      <ul className="cards">
        {soon.map(({ course, batch }) => (
          <li key={batch.id} className="card">
            <p className="small">Starts {shortDate(batch.start)}</p>
            <h3><Link href={`/courses/${course.slug}?tab=batches`}>{course.title}</Link></h3>
            <p>{dayPattern(batch.days)}<br />{istTime(batch.time)} IST, {batch.weeks} weeks</p>
            <p className="foot"><b>{rupees(batch.pricePaise)}</b><span>{batch.seatsLeft} of {batch.seatsTotal} seats left</span></p>
          </li>
        ))}
      </ul>
    </section>
  );
}
