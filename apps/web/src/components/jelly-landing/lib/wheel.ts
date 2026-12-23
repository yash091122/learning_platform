// The mouse wheel, smoothed, and moved in the same beat as the picture. Left to itself the browser scrolls the page a moment
// before the picture knows about it, and everything printed on the wall slides about against the text.
// Keys, the scrollbar, links and fingers are left alone. A touchpad is smooth already, so it is only put in step.
import gsap from 'gsap';

export function smoothWheel() {
  let to = 0, at = 0, set = 0, going = false, lag = 90;
  const stop = () => { going = false; gsap.ticker.remove(step); };
  const step = (_t: number, ms: number) => {
    if (Math.abs(scrollY - set) > 2) return stop(); // something else has taken over
    to = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, to));
    at += (to - at) * (1 - Math.exp(-ms / lag)); if (Math.abs(to - at) < 0.5) at = to;
    scrollTo({ top: at, behavior: 'instant' }); set = scrollY;
    if (at === to) stop();
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !document.documentElement.classList.contains('open')) return;
    e.preventDefault();
    if (!going) { to = at = set = scrollY; going = true; gsap.ticker.add(step, false, true); }
    const by = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight * 0.9 : 1);
    lag = Math.abs(by) > 48 ? 90 : 18; to += by;
  };
  addEventListener('wheel', wheel, { passive: false });
  return () => { removeEventListener('wheel', wheel); stop(); };
}
