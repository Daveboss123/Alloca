import type { MetadataRoute } from "next";
import { demo } from "@/lib/site/evidence";
import { siteUrl } from "@/lib/site/url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["/", "/demo", "/guide", "/store", `/store/${demo.drop}`, "/studio", "/gateway", "/explorer", "/docs"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "/" ? "weekly" : "daily",
    priority: path === "/" ? 1 : 0.6,
  }));
}
