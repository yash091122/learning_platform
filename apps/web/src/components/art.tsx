import { useId, useMemo } from "react";
import { drawing } from "./jelly-landing/jelly/drawings";

/* One of the landing's ink-and-red icons (names: jelly-landing/jelly/drawings.ts). `on="dark"` is for the charcoal cards. */
export function Art({ name, on = "page", className = "" }: { name: string; on?: "page" | "dark"; className?: string }) {
  const id = useId().replace(/[^\w-]/g, "");
  // every drawing uses the same ids, so they are made its own
  const html = useMemo(
    () => drawing(name, on).replace(/id="([^"]+)"/g, `id="${id}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${id}$1)`),
    [name, on, id],
  );
  return <span aria-hidden className={`block [&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
