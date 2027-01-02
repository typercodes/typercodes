import { NextResponse } from "next/server";
import { DEFAULT_SITE_SETTINGS, getDb, getSiteSettings, invalidateSiteSettingsCache } from "@/lib/db";
import { logAdminAction, requireAdmin } from "@/lib/auth/session";
import { syncAllLinkedDiscordRoles } from "@/lib/discord";
import { isValidLanguage } from "@/lib/languages";
import { resolveEffectiveSeason, sanitizeSeasonalSettings } from "@/lib/seasons";
import { isThemeAccessible, THEMES } from "@/lib/themes";
import type { SiteSettingsDTO, SponsorAdItem } from "@/lib/types";

const VALID_THEME_IDS = new Set(THEMES.map((t) => t.id));

export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  return NextResponse.json(
    { settings: await getSiteSettings() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  let body: Partial<SiteSettingsDTO>;
  try {
    body = (await req.json()) as Partial<SiteSettingsDTO>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const current = await getSiteSettings();
  const enabledLanguages = Array.isArray(body.enabledLanguages)
    ? body.enabledLanguages.filter((l) => isValidLanguage(l))
    : current.enabledLanguages;

  let supporters = current.supporters;
  if (Array.isArray(body.supporters)) {
    const seen = new Set<string>();
    const cleaned: string[] = [];
    for (const raw of body.supporters) {
      if (typeof raw !== "string") continue;
      const name = raw.trim().slice(0, 60);
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      cleaned.push(name);
      if (cleaned.length >= 200) break;
    }
    supporters = cleaned;
  }

  let donationUrl = current.donationUrl;
  if (typeof body.donationUrl === "string") {
    const rawUrl = body.donationUrl.trim().slice(0, 300);
    if (!rawUrl) {
      donationUrl = "";
    } else {
      let validDonation = false;
      try {
        const parsed = new URL(rawUrl);
        validDonation =
          parsed.protocol === "https:" ||
          parsed.protocol === "http:" ||
          parsed.protocol === "mailto:";
      } catch {
        validDonation = false;
      }
      if (validDonation) {
        donationUrl = rawUrl;
      } else {
        return NextResponse.json(
          { error: "Donation URL must start with https://, http://, or mailto:." },
          { status: 400 }
        );
      }
    }
  }

  const seasonal =
    body.seasonal !== undefined
      ? sanitizeSeasonalSettings(
          {
            ...current.seasonal,
            ...body.seasonal,
            schedule: body.seasonal.schedule
              ? { ...current.seasonal.schedule, ...body.seasonal.schedule }
              : current.seasonal.schedule,
          },
          current.seasonal
        )
      : current.seasonal;

  const candidateTheme = typeof body.defaultTheme === "string" ? body.defaultTheme.trim() : "";
  const defaultTheme =
    candidateTheme && VALID_THEME_IDS.has(candidateTheme) && isThemeAccessible(candidateTheme, seasonal)
      ? candidateTheme
      : isThemeAccessible(current.defaultTheme, seasonal)
      ? current.defaultTheme
      : "typer-dark";

  const rawAds = body.ads && typeof body.ads === "object" ? body.ads : undefined;
  const currentAds = current.ads ?? DEFAULT_SITE_SETTINGS.ads!;
  let nextAds = currentAds;

  const sanitizeAdCtaUrl = (raw: unknown, fallback: string): string => {
    if (typeof raw !== "string") return fallback;
    const trimmed = raw.trim().slice(0, 300);
    if (!trimmed) return "";
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "mailto:") {
        return trimmed;
      }
    } catch {
      // ignore invalid url
    }
    return fallback;
  };

  const sanitizeAdImageUrl = (raw: unknown, fallback: string): string => {
    if (typeof raw !== "string") return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
      return trimmed.length <= 450_000 ? trimmed : fallback;
    }
    if (trimmed.length <= 500) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === "https:") return trimmed;
      } catch {
        // ignore invalid url
      }
    }
    return fallback;
  };

  const sanitizeAdItem = (raw: unknown, fallbackIdx: number): SponsorAdItem | null => {
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Partial<SponsorAdItem>;
    const rawId = typeof r.id === "string" ? r.id.trim().slice(0, 48) : "";
    return {
      id: rawId || `ad_${fallbackIdx + 1}`,
      name: typeof r.name === "string" ? r.name.trim().slice(0, 60) : "",
      enabled: typeof r.enabled === "boolean" ? r.enabled : true,
      format: r.format === "image" ? "image" : "text",
      imageUrl: sanitizeAdImageUrl(r.imageUrl, ""),
      imageAlt: typeof r.imageAlt === "string" ? r.imageAlt.trim().slice(0, 120) : "",
      imageFit: r.imageFit === "contain" ? "contain" : "cover",
      badge:
        typeof r.badge === "string" && r.badge.trim()
          ? r.badge.trim().slice(0, 24)
          : "Ad",
      headline: typeof r.headline === "string" ? r.headline.trim().slice(0, 120) : "",
      body: typeof r.body === "string" ? r.body.trim().slice(0, 180) : "",
      ctaText:
        typeof r.ctaText === "string" && r.ctaText.trim()
          ? r.ctaText.trim().slice(0, 32)
          : "OPEN",
      ctaUrl: sanitizeAdCtaUrl(r.ctaUrl, ""),
    };
  };

  if (rawAds) {
    const safeCtaUrl = sanitizeAdCtaUrl(rawAds.ctaUrl, currentAds.ctaUrl);
    const safeImageUrl = sanitizeAdImageUrl(rawAds.imageUrl, currentAds.imageUrl ?? "");
    let nextItems = currentAds.items ?? [];
    if (Array.isArray(rawAds.items)) {
      nextItems = rawAds.items
        .slice(0, 25)
        .map((item, idx) => sanitizeAdItem(item, idx))
        .filter((item): item is SponsorAdItem => item !== null);
    }

    nextAds = {
      enabled: typeof rawAds.enabled === "boolean" ? rawAds.enabled : currentAds.enabled,
      format:
        rawAds.format === "image"
          ? "image"
          : rawAds.format === "text"
          ? "text"
          : currentAds.format ?? "text",
      imageUrl: safeImageUrl,
      imageAlt:
        typeof rawAds.imageAlt === "string"
          ? rawAds.imageAlt.trim().slice(0, 120)
          : currentAds.imageAlt ?? "",
      imageFit:
        rawAds.imageFit === "contain"
          ? "contain"
          : rawAds.imageFit === "cover"
          ? "cover"
          : currentAds.imageFit ?? "cover",
      badge:
        typeof rawAds.badge === "string" && rawAds.badge.trim()
          ? rawAds.badge.trim().slice(0, 24)
          : currentAds.badge || "Ad",
      headline:
        typeof rawAds.headline === "string"
          ? rawAds.headline.trim().slice(0, 120)
          : currentAds.headline,
      body:
        typeof rawAds.body === "string"
          ? rawAds.body.trim().slice(0, 180)
          : currentAds.body,
      ctaText:
        typeof rawAds.ctaText === "string" && rawAds.ctaText.trim()
          ? rawAds.ctaText.trim().slice(0, 32)
          : currentAds.ctaText || "OPEN",
      ctaUrl: safeCtaUrl,
      items: nextItems,
    };
  }

  const next: SiteSettingsDTO = {
    siteName: typeof body.siteName === "string" && body.siteName.trim() ? body.siteName.trim().slice(0, 40) : current.siteName,
    tagline: typeof body.tagline === "string" ? body.tagline.trim().slice(0, 40) : current.tagline,
    maintenanceMode: typeof body.maintenanceMode === "boolean" ? body.maintenanceMode : current.maintenanceMode,
    registrationOpen: typeof body.registrationOpen === "boolean" ? body.registrationOpen : current.registrationOpen,
    bannerEnabled: typeof body.bannerEnabled === "boolean" ? body.bannerEnabled : current.bannerEnabled,
    githubFetcherEnabled: typeof body.githubFetcherEnabled === "boolean" ? body.githubFetcherEnabled : current.githubFetcherEnabled,
    defaultLanguage: isValidLanguage(body.defaultLanguage) ? body.defaultLanguage : current.defaultLanguage,
    defaultTheme,
    enabledLanguages: enabledLanguages.length > 0 ? enabledLanguages : DEFAULT_SITE_SETTINGS.enabledLanguages,
    supporters,
    donationUrl,
    generatorDefaults: {
      includeComments:
        typeof body.generatorDefaults?.includeComments === "boolean"
          ? body.generatorDefaults.includeComments
          : current.generatorDefaults.includeComments,
      includeTypes:
        typeof body.generatorDefaults?.includeTypes === "boolean"
          ? body.generatorDefaults.includeTypes
          : current.generatorDefaults.includeTypes,
      symbolBoost:
        typeof body.generatorDefaults?.symbolBoost === "boolean"
          ? body.generatorDefaults.symbolBoost
          : current.generatorDefaults.symbolBoost,
      defaultLines:
        body.generatorDefaults?.defaultLines !== undefined
          ? Math.max(6, Math.min(40, Math.floor(Number(body.generatorDefaults.defaultLines))))
          : current.generatorDefaults.defaultLines,
    },
    seasonal,
    ads: nextAds,
  };

  const db = await getDb();
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO site_settings (key, value_json, updated_at, updated_by)
     VALUES ('config', ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    [JSON.stringify(next), now, auth.user.id]
  );

  invalidateSiteSettingsCache();

  const supportersChanged =
    JSON.stringify(current.supporters.map((s) => s.toLowerCase()).sort()) !==
    JSON.stringify(next.supporters.map((s) => s.toLowerCase()).sort());
  if (supportersChanged) {
    await Promise.race([
      syncAllLinkedDiscordRoles().catch(() => {}),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  }

  await logAdminAction(auth.user.id, "settings.update", "site_settings", "config", {
    maintenanceMode: next.maintenanceMode,
    registrationOpen: next.registrationOpen,
    bannerEnabled: next.bannerEnabled,
    githubFetcherEnabled: next.githubFetcherEnabled,
    supportersCount: next.supporters.length,
    hasDonationUrl: Boolean(next.donationUrl),
    activeSeason: next.seasonal.activeSeason,
    autoSchedule: next.seasonal.autoSchedule,
    effectiveSeason: resolveEffectiveSeason(next.seasonal),
  });

  return NextResponse.json(
    { settings: next },
    { headers: { "Cache-Control": "no-store" } }
  );
}
