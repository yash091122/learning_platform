/* Speech to text by the browser itself (Chrome, Edge, Safari). It asks for the microphone the first time. */

type Result = { readonly length: number; [i: number]: { [i: number]: { transcript: string } } };
type Recognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: Result }) => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type Maker = new () => Recognizer;

/** `end` is always called last, once. Null where the browser cannot do it. */
export function dictate(on: { text: (t: string) => void; talking: (yes: boolean) => void; error: (kind: string) => void; end: () => void }) {
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker };
  const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Speech) return null;
  const r = new Speech();
  r.lang = "en-IN";
  r.continuous = true;
  r.interimResults = true;
  r.onresult = (e) => on.text(Array.from({ length: e.results.length }, (_, i) => e.results[i][0].transcript.trim()).join(" ").trim());
  r.onspeechstart = () => on.talking(true);
  r.onspeechend = () => on.talking(false);
  r.onerror = (e) => on.error(e.error);
  r.onend = on.end;
  r.start();
  return {
    stop: () => r.stop(),
    /** Leaving the page: no more callbacks. */
    cancel() {
      r.onend = r.onerror = r.onresult = null;
      r.abort();
    },
  };
}
