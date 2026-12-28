import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { BrandMark } from '@/components/icons';
import { BRAND } from '../content/story';
import { useJellico } from '../jellico/useJellico';
import { ButtonGlass, Goo } from './Goo';

const LINKS = [['who', 'What we cover'], ['day', 'A week'], ['team', 'How it works'], ['questions', 'Questions']];

/** Send the bubble to a link, or away. Its front edge goes first and its back edge snaps after it. */
function slide(bead: HTMLElement, to?: HTMLElement | null) {
  if (!to?.offsetWidth) { gsap.to(bead, { opacity: 0, scale: 0.6, duration: 0.25, overwrite: 'auto' }); return; }
  const l = to.offsetLeft, r = l + to.offsetWidth, hidden = +gsap.getProperty(bead, 'opacity') < 0.1, right = l > parseFloat(String(gsap.getProperty(bead, '--l')));
  if (hidden) gsap.set(bead, { '--l': `${l}px`, '--r': `${r}px` });
  const front = { duration: 0.28, ease: 'power3.out' }, back = { duration: 0.7, ease: 'elastic.out(1,0.6)', delay: 0.04 };
  gsap.to(bead, { opacity: 1, scale: 1, duration: 0.2, overwrite: true });
  gsap.to(bead, { '--r': `${r}px`, ...(right ? front : back) }); gsap.to(bead, { '--l': `${l}px`, ...(right ? back : front) });
}

export function Nav() {
  const { scene, open } = useJellico(), links = useRef<HTMLElement>(null), bead = useRef<HTMLSpanElement>(null);
  const here = scene === 'courses' ? 'who' : scene.split('-')[0], home = () => slide(bead.current!, links.current?.querySelector<HTMLElement>('[aria-current]'));
  useEffect(home, [here, open]);
  return (
    <header className="nav" onPointerLeave={home}>
      <Goo />
      <a className="logo" href="#be"><BrandMark className="mark" />{BRAND}</a>
      <nav ref={links} aria-label="On this page">
        <span ref={bead} className="bead" />
        {LINKS.map(([id, text]) => (
          <a key={id} href={`#${id}`} aria-current={here === id || undefined} onPointerEnter={(e) => slide(bead.current!, e.currentTarget)} onFocus={(e) => slide(bead.current!, e.currentTarget)}>{text}</a>
        ))}
      </nav>
      <div className="end">
        <Link className="login" href="/login">Log in</Link>
        <Link className="cta" href="/signup"><ButtonGlass tinted /><span>Sign up free</span></Link>
      </div>
    </header>
  );
}
