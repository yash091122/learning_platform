import { AnimatedTitle, DrawLine } from "./motion";

/* Section heading: words rise in and a hand-drawn squiggle draws itself on scroll. */
export function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <div className="inline-block">
      <AnimatedTitle as="h2" id={id} text={children} by="words" onScroll className="text-2xl font-extrabold tracking-tight" />
      <DrawLine
        className="-mt-0.5 h-3 w-36"
        viewBox="0 0 200 12"
        d="M2 8 Q 18 1, 34 7 T 66 7 T 98 7 T 130 7 T 162 7 T 198 6"
        stroke="var(--color-brand)"
        width={4}
        delay={0.3}
      />
    </div>
  );
}
