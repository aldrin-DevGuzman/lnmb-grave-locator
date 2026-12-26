import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "LNMB Grave Locator", short_name: "LNMB Locator", start_url: "/", display: "standalone",
    description: "Find a grave at the Libingan ng mga Bayani and get directions to it.",
    background_color: "#1d4a31", theme_color: "#1d4a31",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
