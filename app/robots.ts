import { origin } from "@/lib/site";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/sheets/"],
    },
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}
