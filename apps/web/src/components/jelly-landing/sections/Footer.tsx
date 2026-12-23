import Link from 'next/link';
import { FOOTER_LINKS } from '@/lib/site';
import { useVariant } from '../content/variant';

const LINKS = [['be', 'Back to the top'], ['who', 'What we cover'], ['day', 'A week of prep'], ['team', 'How it works'], ['boss', 'Our promises'], ['questions', 'Questions']];
const PAGES = Object.values(FOOTER_LINKS).flat();

export function Footer() {
  const { calm } = useVariant();
  return (
    <footer>
      <nav aria-label="Around the page">{LINKS.map(([id, text]) => <a key={id} href={`#${id}`}>{text}</a>)}</nav>
      <nav aria-label="More pages" className="pages">{PAGES.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}</nav>
      {calm && <p>Jelly design by Aryan Rana, used with permission.</p>}
    </footer>
  );
}
