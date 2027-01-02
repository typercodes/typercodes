import type { MetadataRoute } from "next";
import { LANGUAGES } from "@/lib/languages";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL || "https://typer.codes";
  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/practice`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/leaderboard`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/race`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/changelog`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/settings`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/security`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const languageEntries: MetadataRoute.Sitemap = LANGUAGES.map((lang) => ({
    url: `${base}/practice/${lang.id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: lang.tier === "core" ? 0.85 : 0.75,
  }));

  return [...staticEntries, ...languageEntries];
}
