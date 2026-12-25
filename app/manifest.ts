import type { MetadataRoute } from "next";
import { strings } from "@/lib/strings";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${strings.hotelName} · ${strings.appTagline}`,
    short_name: strings.hotelName,
    description: strings.appTagline,
    start_url: "/",
    display: "standalone",
    background_color: "#F6F5F3",
    theme_color: "#82202F",
    lang: "hi",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
