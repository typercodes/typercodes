import type { Metadata } from "next";
import Link from "next/link";
import { LANGUAGES, type LanguageCategory } from "@/lib/languages";
import { LanguageIcon } from "@/components/LanguageIcon";

export const metadata: Metadata = {
  title: "Code Typing Practice Across 40 Programming Languages",
  description:
    "Choose from 40 programming, shell, and data languages to practice coding typing speed, symbols, brackets, and real GitHub syntax on typer.codes.",
  alternates: {
    canonical: "/practice",
  },
};

const GROUPS: Array<{ key: LanguageCategory; label: string; blurb: string }> = [
  {
    key: "code",
    label: "programming languages",
    blurb: "practice real syntax, brackets, arrows, type annotations, and control flow",
  },
  {
    key: "shell",
    label: "shell & cli",
    blurb: "build muscle memory for flags, pipes, redirections, and terminal commands",
  },
  {
    key: "data",
    label: "data, markup & infra",
    blurb: "type sql queries, css selectors, yaml configs, dockerfiles, and schemas fast",
  },
];

export default function PracticeIndexPage() {
  const baseUrl = process.env.SITE_URL || "https://typer.codes";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Code Typing Practice Across 40 Programming Languages",
    url: `${baseUrl}/practice`,
    description:
      "Browse all 40 programming, shell, and data languages supported by typer.codes.",
    numberOfItems: LANGUAGES.length,
  };

  return (
    <div className="w-full max-w-[1040px] mx-auto py-8 sm:py-12 flex flex-col gap-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="flex flex-col gap-3">
        <div className="text-xs text-[var(--sub)] flex items-center gap-2">
          <Link href="/" className="hover:text-[var(--text)] transition-colors">
            home
          </Link>
          <span>/</span>
          <span className="text-[var(--text)]">practice</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          code typing practice across 40 languages
        </h1>
        <p className="text-sm text-[var(--sub)] max-w-2xl leading-relaxed">
          Pick any language to inspect its syntax profile, preview a generated snippet, and launch
          an instant typing test with Syntax DNA tracking and live leaderboards.
        </p>
      </header>

      <div className="flex flex-col gap-8">
        {GROUPS.map((group) => {
          const items = LANGUAGES.filter((l) => l.category === group.key);
          return (
            <section key={group.key} className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-sm font-medium text-[var(--main)]">{group.label}</h2>
                <p className="text-xs text-[var(--sub)]">{group.blurb}</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {items.map((lang) => (
                  <Link
                    key={lang.id}
                    href={`/practice/${lang.id}`}
                    className="rounded-lg bg-[var(--bg-alt)] px-3.5 py-3 flex items-center justify-between gap-2 text-xs text-[var(--text)] hover:bg-[var(--sub-alt)] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <LanguageIcon language={lang.id} size={15} />
                      <span className="truncate font-medium">{lang.name}</span>
                    </span>
                    <span className="text-[0.66rem] text-[var(--sub)] shrink-0">
                      {lang.extensions[0] || lang.short}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
