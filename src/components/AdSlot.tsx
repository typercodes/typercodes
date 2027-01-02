"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Play } from "lucide-react";
import { useApp } from "./AppContext";
import type { SponsorAdConfig, SponsorAdItem } from "@/lib/types";

export type AdSlotPlacement = "footer" | "results" | "sidebar";

function isCreativeValid(item: Pick<SponsorAdItem, "format" | "imageUrl" | "headline" | "ctaUrl">): boolean {
  if (item.format === "image") {
    return Boolean(item.imageUrl?.trim());
  }
  return Boolean(item.headline?.trim() && item.ctaUrl?.trim());
}

function getActiveAds(ad?: SponsorAdConfig): SponsorAdItem[] {
  if (!ad || ad.enabled === false) return [];

  if (Array.isArray(ad.items) && ad.items.length > 0) {
    return ad.items.filter((item) => item.enabled && isCreativeValid(item));
  }

  const legacy: SponsorAdItem = {
    id: "legacy",
    name: "Sponsor",
    enabled: ad.enabled,
    format: ad.format === "image" ? "image" : "text",
    imageUrl: ad.imageUrl ?? "",
    imageAlt: ad.imageAlt ?? "",
    imageFit: ad.imageFit === "contain" ? "contain" : "cover",
    badge: ad.badge || "Ad",
    headline: ad.headline || "",
    body: ad.body || "",
    ctaText: ad.ctaText || "OPEN",
    ctaUrl: ad.ctaUrl || "",
  };

  return isCreativeValid(legacy) ? [legacy] : [];
}

export function AdSlot({
  placement,
  className = "",
}: {
  placement: AdSlotPlacement;
  className?: string;
}) {
  const pathname = usePathname();
  const { prefs, siteSettings, isTypingActive } = useApp();

  const activeAds = useMemo(() => getActiveAds(siteSettings.ads), [siteSettings.ads]);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (activeAds.length <= 1) {
      setSelectedIdx(0);
      return;
    }
    setSelectedIdx(Math.floor(Math.random() * activeAds.length));
  }, [activeAds.length, pathname]);

  if (isTypingActive) return null;
  if (prefs.adsMode === "off") return null;

  // Never render footer/sidebar ads on the typing or race pages
  if (placement !== "results" && (pathname === "/" || pathname.startsWith("/race"))) {
    return null;
  }

  const placements = prefs.adPlacements ?? { footer: false, results: true, sidebar: false };
  const enabledForPlacement =
    prefs.adsMode === "sellout" || Boolean(placements[placement]);
  if (!enabledForPlacement) return null;

  const chosen = activeAds[selectedIdx % Math.max(1, activeAds.length)];

  // Empty / unconfigured ad placeholder matching Monkeytype's dark Ad block
  if (!chosen) {
    if (placement === "sidebar") {
      return (
        <aside
          aria-label="Ad"
          className={`w-full h-[220px] rounded-md bg-[var(--bg-alt)] flex items-center justify-center ${className}`}
        >
          <span className="px-2.5 py-0.5 rounded bg-[var(--sub)]/45 text-[var(--bg)] font-bold text-lg tracking-tight select-none">
            Ad
          </span>
        </aside>
      );
    }

    return (
      <div
        aria-label="Ad"
        className={`w-full max-w-[728px] mx-auto h-[84px] shrink-0 box-border rounded-md bg-[var(--bg-alt)] flex items-center justify-center ${className}`}
      >
        <span className="px-2.5 py-0.5 rounded bg-[var(--sub)]/45 text-[var(--bg)] font-bold text-lg tracking-tight select-none">
          Ad
        </span>
      </div>
    );
  }

  const badge = chosen.badge?.trim() || "Ad";
  const ctaUrl = chosen.ctaUrl?.trim() || "";
  const isExternal = /^https?:\/\//i.test(ctaUrl);

  // Full-image banner ad
  if (chosen.format === "image" && chosen.imageUrl?.trim()) {
    const imgSrc = chosen.imageUrl.trim();
    const imgAlt = chosen.imageAlt?.trim() || "Sponsor advertisement";
    const imgFitClass = chosen.imageFit === "contain" ? "object-contain" : "object-cover";
    const inner = (
      <>
        <img
          src={imgSrc}
          alt={imgAlt}
          className={`w-full h-full ${imgFitClass}`}
        />
        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[0.6rem] font-semibold uppercase tracking-wider pointer-events-none">
          {badge}
        </span>
      </>
    );

    if (ctaUrl) {
      return (
        <a
          href={ctaUrl}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noreferrer noopener sponsored" : undefined}
          aria-label={imgAlt}
          className={`w-full max-w-[728px] mx-auto h-[90px] shrink-0 box-border rounded-md overflow-hidden relative block bg-[var(--bg-alt)] ${className}`}
        >
          {inner}
        </a>
      );
    }

    return (
      <div
        aria-label={imgAlt}
        className={`w-full max-w-[728px] mx-auto h-[90px] shrink-0 box-border rounded-md overflow-hidden relative block bg-[var(--bg-alt)] ${className}`}
      >
        {inner}
      </div>
    );
  }

  const headline = chosen.headline.trim();
  const body = chosen.body?.trim() || "";
  const ctaText = chosen.ctaText?.trim() || "OPEN";

  if (placement === "sidebar") {
    return (
      <aside
        aria-label="Advertisement"
        className={`w-full rounded-md overflow-hidden bg-[var(--text)] text-[var(--bg)] p-4 flex flex-col justify-between gap-3 ${className}`}
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--bg)]/55">
            {badge}
          </span>
          <div className="text-sm font-bold leading-snug text-[var(--bg)]">
            {headline}
          </div>
          {body && (
            <p className="text-xs text-[var(--bg)]/70 leading-relaxed">{body}</p>
          )}
        </div>
        <a
          href={ctaUrl}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noreferrer noopener sponsored" : undefined}
          className="bg-[#1fb36a] hover:bg-[#199e5c] text-white font-semibold uppercase tracking-wide text-xs px-5 py-2 rounded-full inline-flex items-center justify-center gap-1.5 transition-colors w-full"
        >
          <span>{ctaText}</span>
          <Play size={11} fill="currentColor" strokeWidth={0} />
        </a>
      </aside>
    );
  }

  return (
    <div
      aria-label="Advertisement"
      className={`w-full max-w-[728px] mx-auto min-h-[84px] shrink-0 box-border rounded-md overflow-hidden bg-[var(--text)] text-[var(--bg)] flex items-center justify-between gap-4 px-5 py-3 ${className}`}
    >
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-[0.65rem] font-medium uppercase tracking-wider text-[var(--bg)]/55">
          {badge}
        </span>
        <span className="text-sm sm:text-base font-bold text-[var(--bg)] truncate">
          {headline}
        </span>
        {body && (
          <span className="text-xs text-[var(--bg)]/70 truncate hidden sm:inline">
            {body}
          </span>
        )}
      </div>

      <a
        href={ctaUrl}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noreferrer noopener sponsored" : undefined}
        className="bg-[#1fb36a] hover:bg-[#199e5c] text-white font-semibold uppercase tracking-wide text-sm px-6 py-2.5 rounded-full inline-flex items-center gap-2 shrink-0 transition-colors"
      >
        <span>{ctaText}</span>
        <Play size={12} fill="currentColor" strokeWidth={0} />
      </a>
    </div>
  );
}
