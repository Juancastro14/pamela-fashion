import type { MetadataRoute } from "next";

const BASE_URL =
  process.env.AUTH_URL ?? process.env.VERCEL_URL
    ? process.env.AUTH_URL ?? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/checkout", "/carrito", "/orden/"],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
