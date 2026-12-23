import { useEffect, useState } from "react";

/* Clock that ticks every `ms` (client only, as cacheComponents requires). 0 until mounted. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, ms);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [ms]);
  return now;
}

/* Value from localStorage, read after mount; writes go straight back. `ready` turns true once read. */
export function useStored<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) setV(JSON.parse(raw) as T);
      } catch {}
      setReady(true);
    }, 0);
    return () => clearTimeout(t);
  }, [key]);
  const set = (next: T | ((p: T) => T)) =>
    setV((p) => {
      const val = typeof next === "function" ? (next as (p: T) => T)(p) : next;
      localStorage.setItem(key, JSON.stringify(val));
      return val;
    });
  return [v, set, ready] as const;
}
