"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, type ComponentType, type KeyboardEvent, type MouseEvent, type SVGProps } from "react";

/* its glass is a large file: the bar is in the page from the start and comes alive when the file arrives */
const GlassTabBar = dynamic(() => import("./liquid-glass/glass-tab-bar"));

const TAB = "[role=tab]";

type NavTab = { href: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> };

/* The lens bends a picture of the bar's first canvas, so the bar's rounded end showed up as a second glass inside it.
   A plain canvas put first gives it one even colour instead (`.lens-fill` in glass.css). */
function LensFill() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const bar = mark.current?.parentElement?.querySelector("[role=tablist]");
    const fill = document.createElement("canvas");
    const ctx = fill.getContext("2d");
    if (!bar || !ctx) return;
    fill.className = "lens-fill";
    fill.width = fill.height = 8;
    /* where the kit draws it: well past the bar on every side */
    Object.assign(fill.style, { left: "-200px", top: "-200px", width: "1600px", height: "480px" });
    bar.prepend(fill);
    ctx.fillStyle = getComputedStyle(fill).backgroundColor;
    ctx.fillRect(0, 0, 8, 8);
    return () => fill.remove();
  }, []);
  return <span ref={mark} hidden />;
}

/* The main sections as a bar of glass (GlassTabBar, liquidglass.onemorethink.dev) that goes to pages.
   `active` is the index of the current section, -1 for none. */
export function GlassNav({ tabs, active, className }: { tabs: readonly NavTab[]; active: number; className?: string }) {
  const path = usePathname();
  const router = useRouter();
  /* the selection stays on the pressed tab while its page loads */
  const [shown, setShown] = useOptimistic(tabs[active]?.href ?? "");
  const pressed = useRef("");

  const go = (href: string) =>
    startTransition(() => {
      setShown(href);
      router.push(href);
    });

  /* The bar only reports a new choice. Pressing the current section from one of its inner pages goes to its first page. */
  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    const tab = (e.target as Element).closest(TAB);
    if (!tab) return;
    const href = tabs[[...e.currentTarget.querySelectorAll(TAB)].indexOf(tab)]?.href;
    const again = href === shown && (e.detail === 0 || pressed.current === shown);
    if (again && href !== path) go(href);
  };

  const onPointerDownCapture = (e: MouseEvent<HTMLDivElement>) => {
    pressed.current = shown;
    e.currentTarget.dataset.pressed = "";
  };
  /* the focus ring is for moving by keyboard: any other key (a screenshot's) leaves a pressed tab as it is */
  const onKeyUp = (e: KeyboardEvent<HTMLDivElement>) => {
    if (/^(Tab|Home|End|Arrow.+)$/.test(e.key)) delete e.currentTarget.dataset.pressed;
  };

  return (
    <div className="glass-nav" onPointerDownCapture={onPointerDownCapture} onClickCapture={onClickCapture} onKeyUp={onKeyUp}>
      {/* the kit shades its lens and its shadow in grey: this turns both to red */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id="lens-blush" colorInterpolationFilters="sRGB">
          <feColorMatrix values="0.15 0 0 0 0.85  0 0.65 0 0 0.29  0 0.65 0 0 0.29  0 0 0 1 0" />
        </filter>
      </svg>
      <GlassTabBar
        aria-label="Sections"
        lens="liquid"
        items={tabs.map(({ href, label, Icon }) => ({ value: href, label, icon: <Icon /> }))}
        value={shown}
        onValueChange={go}
        className={className}
      >
        <LensFill />
      </GlassTabBar>
    </div>
  );
}
