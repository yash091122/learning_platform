import Link from 'next/link';
import { Avatar } from '@/components/ui';
import { TUTORS } from '@/lib/catalog';

/** Three of the people who teach. */
export function MeetTutors() {
  return (
    <section className="plain" aria-labelledby="tutors">
      <div className="top"><h2 id="tutors">Meet your tutors</h2><Link href="/tutors">See all tutors</Link></div>
      <ul className="cards">
        {TUTORS.filter((t) => t.approved).slice(0, 3).map((t) => (
          <li key={t.slug} className="card">
            <Avatar seed={t.avatarSeed} size={72} ring={false} />
            <h3><Link href={`/tutors/${t.slug}`}>{t.name}</Link></h3>
            <p>{t.background[0]}</p>
            <p className="foot"><b>★ {t.rating}</b><span>{t.years} years teaching</span></p>
          </li>
        ))}
      </ul>
    </section>
  );
}
