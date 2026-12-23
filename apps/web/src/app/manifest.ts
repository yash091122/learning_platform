import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/site";

/* Lets phones add the app to the home screen (SH-08). Colours match the app background. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND} · Live placement prep`,
    short_name: BRAND,
    description: "Live placement-prep classes with real tutors, every week.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#FFF8F2",
    theme_color: "#FFE7CC",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
