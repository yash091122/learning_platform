"use client";

/* SH-02 when even the root layout fails: renders its own document, so it brings the styles and providers. */
import "./globals.css";
import { Providers } from "@/components/providers";
import { ErrorScreen } from "@/components/system";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en" className="antialiased">
      <body className="font-sans">
        <title>Something went wrong</title>
        <Providers>
          <ErrorScreen error={error} retry={retry} />
        </Providers>
      </body>
    </html>
  );
}
