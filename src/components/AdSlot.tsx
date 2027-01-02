"use client";

import { usePathname } from "next/navigation";
import { Play } from "lucide-react";
import { useApp } from "./AppContext";

export type AdSlotPlacement = "footer" | "results" | "sidebar";

export function AdSlot({
  placement,
  className = "",
}: {
  placement: AdSlotPlacement;
  className?: string;
}) {
  const pathname = usePathname();
  const { prefs, siteSettings, isTypingActive } = useApp();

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

  const ad = siteSettings.ads;
  const hasActiveAd = Boolean(
    ad?.enabled && ad.headline?.trim() && ad.ctaUrl?.trim()
  );

  // Empty / unconfigured ad placeholder matching Monkeytype's dark Ad block
  if (!hasActiveAd) {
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

  const badge = ad?.badge?.trim() || "Ad";
  const headline = ad!.headline.trim();
  const body = ad?.body?.trim() || "";
  const ctaText = ad?.ctaText?.trim() || "OPEN";
  const ctaUrl = ad!.ctaUrl.trim();
  const isExternal = /^https?:\/\//i.test(ctaUrl);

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
