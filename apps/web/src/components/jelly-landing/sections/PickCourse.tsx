import gsap from 'gsap';
import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';
import { hueVars } from '@/lib/course-hue';
import { dayPattern, istTime, rupees, shortDate } from '@/lib/site';
import { ButtonGlass, Goo } from '../components/Goo';
import { SHELF, shelfId } from '../content/shelf';
import { useJellico } from '../jellico/useJellico';
import { still } from '../lib/dom';
import { jelly } from '../lib/skin';

/** Every working day has a shorter name. */
const daysOf = (days: number[]) => (days.join() === '1,2,3,4,5' ? 'Mon to Fri' : dayPattern(days));

/** Cards spring up as they come into view, and their glass goes on wobbling for a moment. */
function useSpringUp() {
  const section = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (still()) return;
    const all = gsap.utils.toArray<HTMLElement>('.say, .course, .all', section.current);
    const ctx = gsap.context(() => gsap.set(all, { y: 90, scale: 0.88, opacity: 0 }));
    const seen = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach(({ target }, i) => {
        seen.unobserve(target);
        ctx.add(() => {
          gsap.to(target, { y: 0, scale: 1, duration: 1.1, delay: i * 0.09, ease: 'elastic.out(1,0.7)', clearProps: 'transform' });
          gsap.to(target, { opacity: 1, duration: 0.3, delay: i * 0.09 });
          gsap.delayedCall(i * 0.09 + 0.18, () => jelly.shake(target, 130));
        });
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    all.forEach((el) => seen.observe(el));
    return () => { seen.disconnect(); ctx.revert(); };
  }, []);
  return section;
}

/** The courses. He comes apart into the icons, and one lands on every card (the stage draws them, and the colour behind them, below the page). */
export function PickCourse() {
  const { stage } = useJellico(), section = useSpringUp();
  return (
    <section ref={section} className="courses" id="courses" data-stop="courses">
      <div className="say">
        <h2>Pick your course.</h2>
        <p className="sub">Small live batches on fixed days, with tutors who’ve done the hiring.</p>
      </div>
      <ul>
        {SHELF.map(({ course, batch, hue }, i) => (
          <li key={course.slug} className="course" style={hueVars(hue)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') stage.current?.hopUp(shelfId(i)); }}>
            <Goo most={38} />
            <h3><Link href={`/courses/${course.slug}`}>{course.title}</Link></h3>
            <p className="when">{daysOf(batch.days)}<br />{istTime(batch.time)} IST<br />From {shortDate(batch.start).split(', ')[1]}</p>
            <p className="left">{batch.seatsLeft} seats left</p>
            <i className="spot" />
            <div className="deal">
              <p><b>{rupees(batch.pricePaise)}</b> <s aria-label={`Usually ${rupees(course.mrpPaise)}`}>{rupees(course.mrpPaise)}</s></p>
              <span className="go" aria-hidden="true"><ButtonGlass tinted /><em>View</em><svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6l6 6-6 6" /></svg></span>
            </div>
          </li>
        ))}
      </ul>
      <Link className="fat all" href="/courses"><ButtonGlass tinted />See all courses</Link>
    </section>
  );
}
