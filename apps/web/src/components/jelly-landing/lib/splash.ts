// What the loading screen (components/Splash.tsx) and the page behind it tell each other. Without one the way is always free.
const free = () => {};

export const splash = {
  /** It still covers the page. */
  on: false,
  /** The page behind it is ready to be seen. */
  ready: free,
  /** Fulfilled once the page may arrive. */
  gone: Promise.resolve(),

  /** Cover the page. `ready` is called when the page is there; what comes back lets it arrive. */
  cover(ready: () => void) {
    let open = free; splash.on = true; splash.ready = ready; splash.gone = new Promise((done) => { open = done; });
    return () => { splash.on = false; splash.ready = free; open(); };
  },
};
