"use client";

import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { useApp } from "./AppContext";

export type AdSlotPlacement = "footer" | "results" | "sidebar";

export function AdSlot({
  placement,
  className = "",
}: {
  placement: AdSlotPlacement;
  className?: string;
}) {
  const { prefs, updatePrefs, siteSettings, isTypingActive } = useApp();

  if (isTypingActive) return null;
  if (prefs.adsMode === "off") return null;

  const placements = prefs.adPlacements ?? { footer: false, results: true, sidebar: false };
  const enabledForPlacement =
    prefs.adsMode === "sellout" || Boolean(placements[placement]);
  if (!enabledForPlacement) return null;

  const ad = siteSettings.ads;
  if (ad && ad.enabled === false) return null;

  const badge = ad?.badge || "sponsor";
  const headline = ad?.headline || "reach thousands of developers daily on typer.codes";
  const body =
    ad?.body ||
    "Minimalist, non-intrusive sponsor placements on results, footer, or sidebar.";
  const ctaText = ad?.ctaText || "advertise here";
  const ctaUrl = ad?.ctaUrl || "mailto:contact@typer.codes?subject=Sponsor%20typer.codes";
  const isExternal = /^https?:\/\//i.test(ctaUrl);

  const handleHideAds = () => {
    updatePrefs({
      adsMode: "off",
      adPlacements: { footer: false, results: false, sidebar: false },
    });
  };

  if (placement === "sidebar") {
    return (
      <aside
        aria-label="Sponsor"
        className={`rounded-xl bg-[var(--bg-alt)] p-4 flex flex-col gap-2.5 text-xs ${className}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.62rem] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--bg)] text-[var(--main)]">
            {badge}
          </span>
          <button
            type="button"
            onClick={handleHideAds}
            title="Hide ads"
            className="text-[0.66rem] text-[var(--sub)] hover:text-[var(--text)] cursor-pointer inline-flex items-center gap-1"
          >
            <span>hide ads</span>
            <X size={11} />
          </button>
        </div>
        <div className="text-[0.8rem] font-medium text-[var(--text)] leading-snug">{headline}</div>
        <p className="text-[0.7rem] text-[var(--sub)] leading-relaxed">{body}</p>
        {isExternal ? (
          <a
            href={ctaUrl}
            target="_blank"
            rel="noreferrer noopener sponsored"
            className="tc-mt-btn bg-[var(--bg)] text-xs py-1.5 px-3 w-fit mt-0.5"
          >
            <span>{ctaText}</span>
            <ArrowUpRight size={12} />
          </a>
        ) : (
          <a
            href={ctaUrl}
            className="tc-mt-btn bg-[var(--bg)] text-xs py-1.5 px-3 w-fit mt-0.5"
          >
            <span>{ctaText}</span>
            <ArrowUpRight size={12} />
          </a>
        )}
      </aside>
    );
  }

  return (
    <div
      aria-label="Sponsor"
      className={`w-full rounded-xl bg-[var(--bg-alt)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <span className="text-[0.62rem] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--bg)] text-[var(--main)] shrink-0">
          {badge}
        </span>
        <span className="text-[var(--text)] font-medium">{headline}</span>
        <span className="text-[var(--sub)] hidden sm:inline">{body}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {isExternal ? (
          <a
            href={ctaUrl}
            target="_blank"
            rel="noreferrer noopener sponsored"
            className="tc-mt-btn bg-[var(--bg)] text-xs py-1.5 px-3"
          >
            <span>{ctaText}</span>
            <ArrowUpRight size={12} />
          </a>
        ) : (
          <a href={ctaUrl} className="tc-mt-btn bg-[var(--bg)] text-xs py-1.5 px-3">
            <span>{ctaText}</span>
            <ArrowUpRight size={12} />
          </a>
        )}
        <Link
          href="/settings#appearance"
          onClick={(e) => {
            e.preventDefault();
            handleHideAds();
          }}
          className="text-[0.68rem] text-[var(--sub)] hover:text-[var(--text)] px-1.5 py-1"
          title="Turn off ads"
        >
          hide ads
        </Link>
      </div>
    </div>
  );
}
