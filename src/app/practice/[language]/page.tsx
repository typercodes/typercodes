import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Crown, Play } from "lucide-react";
import { isValidLanguage, LANGUAGE_MAP, LANGUAGES } from "@/lib/languages";
import { generateProceduralSnippet } from "@/lib/generator";
import { LanguageIcon } from "@/components/LanguageIcon";

function formatLanguageDisplayName(id: string, name: string): string {
  switch (id) {
    case "cpp":
      return "C++";
    case "csharp":
      return "C#";
    case "fsharp":
      return "F#";
    case "typescript":
      return "TypeScript";
    case "javascript":
      return "JavaScript";
    case "sql":
      return "SQL";
    case "html":
      return "HTML";
    case "css":
      return "CSS";
    case "yaml":
      return "YAML";
    case "graphql":
      return "GraphQL";
    case "cli":
      return "CLI";
    case "json":
      return "JSON";
    case "toml":
      return "TOML";
    case "powershell":
      return "PowerShell";
    case "ocaml":
      return "OCaml";
    case "r":
      return "R";
    case "c":
      return "C";
    default:
      return name.charAt(0).toUpperCase() + name.slice(1);
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ language: string }>;
}): Promise<Metadata> {
  const { language } = await params;
  if (!isValidLanguage(language)) {
    return { title: "Language not found" };
  }
  const meta = LANGUAGE_MAP[language];
  const display = formatLanguageDisplayName(meta.id, meta.name);
  const title = `${display} Typing Test & Code Speed Practice`;
  const description = `Practice ${display} (${meta.extensions.join(", ")}) typing speed online with real ${display} syntax, brackets, comments, Syntax DNA drills, and global leaderboards on typer.codes.`;

  return {
    title,
    description,
    keywords: [
      `${meta.name} typing test`,
      `${display} typing practice`,
      `${meta.name} wpm test`,
      `coding typing test ${meta.name}`,
      "developer typing speed",
      "typer.codes",
    ],
    alternates: {
      canonical: `/practice/${meta.id}`,
    },
    openGraph: {
      title: `${title} · typer.codes`,
      description,
      type: "website",
      siteName: "typer.codes",
      images: [{ url: "/og-image.png?v=9", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@typercodes",
      creator: "@typercodes",
      title: `${title} · typer.codes`,
      description,
      images: ["/og-image.png?v=9"],
    },
  };
}

export default async function PracticeLanguagePage({
  params,
}: {
  params: Promise<{ language: string }>;
}) {
  const { language } = await params;
  if (!isValidLanguage(language)) {
    notFound();
  }

  const meta = LANGUAGE_MAP[language];
  const display = formatLanguageDisplayName(meta.id, meta.name);
  const baseUrl = process.env.SITE_URL || "https://typer.codes";

  const sample = generateProceduralSnippet({
    language: meta.id,
    targetLines: 8,
    includeComments: true,
    includeTypes: true,
    seed: 20270102,
  });

  const related = LANGUAGES.filter((l) => l.id !== meta.id && l.category === meta.category).slice(0, 8);

  const faqs = [
    {
      q: `How do I practice ${display} typing speed on typer.codes?`,
      a: `Launch the ${display} test in one click to type procedural ${display} modules or paste any public GitHub ${meta.extensions[0] || meta.short} file URL. You can switch between timed runs (15s to 120s), line counts (6 to 40 lines), and Tape Mode.`,
    },
    {
      q: `What makes ${display} typing practice different from normal word typing tests?`,
      a: `Standard tests only measure plain English prose. ${display} requires fast transitions across symbols, ${meta.commentPrefix} comments, ${meta.indent}-space indentation, and ${meta.casing}Case identifiers. Syntax DNA tracks which exact symbol pairs slow you down.`,
    },
    {
      q: `Do ${display} runs count toward the global leaderboard?`,
      a: `Yes. Standard timed, line, and snippet ${display} runs count toward your personal bests and the global leaderboard once your account has at least 5 minutes typed, with keystroke replay playback and solo ghost racing built in.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
          { "@type": "ListItem", position: 2, name: "Practice", item: `${baseUrl}/practice` },
          {
            "@type": "ListItem",
            position: 3,
            name: `${display} Typing Test`,
            item: `${baseUrl}/practice/${meta.id}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="w-full max-w-[960px] mx-auto py-8 sm:py-12 flex flex-col gap-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-[var(--sub)] flex items-center gap-2">
        <Link href="/" className="hover:text-[var(--text)] transition-colors">
          home
        </Link>
        <span>/</span>
        <Link href="/practice" className="hover:text-[var(--text)] transition-colors">
          practice
        </Link>
        <span>/</span>
        <span className="text-[var(--text)]">{meta.name}</span>
      </nav>

      <header className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-alt)] flex items-center justify-center text-[var(--main)]">
            <LanguageIcon language={meta.id} size={22} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
              {display} typing test
            </h1>
            <p className="text-xs text-[var(--sub)]">
              {meta.extensions.join(" · ")} · {meta.tier} language pack
            </p>
          </div>
        </div>

        <p className="text-sm text-[var(--sub)] max-w-2xl leading-relaxed">
          Measure and improve your {display} coding WPM with realistic procedural snippets, live
          GitHub files, Syntax DNA weakest-pair drills, and instant ghost racing.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={`/?lang=${encodeURIComponent(meta.id)}`}
            className="tc-btn-primary text-xs sm:text-sm px-5 py-2.5"
          >
            <Play size={14} strokeWidth={2.2} />
            <span>start {meta.name} test</span>
          </Link>
          <Link
            href={`/leaderboard?language=${encodeURIComponent(meta.id)}`}
            className="tc-btn-subtle text-xs sm:text-sm px-4 py-2.5"
          >
            <Crown size={14} strokeWidth={2} />
            <span>{meta.name} leaderboard</span>
          </Link>
        </div>
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg bg-[var(--bg-alt)] p-3.5">
          <div className="text-[0.68rem] text-[var(--sub)]">extensions</div>
          <div className="text-xs text-[var(--text)] mt-1 font-mono-code">
            {meta.extensions.join(", ")}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--bg-alt)] p-3.5">
          <div className="text-[0.68rem] text-[var(--sub)]">indentation</div>
          <div className="text-xs text-[var(--text)] mt-1">{meta.indent} spaces</div>
        </div>
        <div className="rounded-lg bg-[var(--bg-alt)] p-3.5">
          <div className="text-[0.68rem] text-[var(--sub)]">comment syntax</div>
          <div className="text-xs text-[var(--text)] mt-1 font-mono-code">{meta.commentPrefix}</div>
        </div>
        <div className="rounded-lg bg-[var(--bg-alt)] p-3.5">
          <div className="text-[0.68rem] text-[var(--sub)]">identifier casing</div>
          <div className="text-xs text-[var(--text)] mt-1">{meta.casing}</div>
        </div>
      </section>

      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-[var(--sub)]">
            sample {meta.name} typing snippet
          </h2>
          <Link
            href={`/?lang=${encodeURIComponent(meta.id)}`}
            className="text-xs text-[var(--main)] hover:underline inline-flex items-center gap-1"
          >
            <span>type this in editor</span>
            <ArrowRight size={12} />
          </Link>
        </div>
        <pre className="rounded-xl bg-[var(--bg-alt)] p-4 sm:p-5 overflow-x-auto text-xs sm:text-sm font-mono-code text-[var(--text)] leading-relaxed">
          <code>{sample.code}</code>
        </pre>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-[var(--text)]">frequently asked questions</h2>
        <div className="flex flex-col gap-2.5">
          {faqs.map((item) => (
            <div key={item.q} className="rounded-xl bg-[var(--bg-alt)] p-4 flex flex-col gap-1.5">
              <h3 className="text-xs sm:text-sm font-medium text-[var(--text)]">{item.q}</h3>
              <p className="text-xs text-[var(--sub)] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="flex flex-col gap-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-medium text-[var(--sub)]">more languages to practice</h2>
            <Link href="/practice" className="text-xs text-[var(--main)] hover:underline">
              view all 40 languages
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/practice/${item.id}`}
                className="rounded-lg bg-[var(--bg-alt)] px-3 py-2 text-xs text-[var(--text)] hover:bg-[var(--sub-alt)] inline-flex items-center gap-2 transition-colors"
              >
                <LanguageIcon language={item.id} size={13} />
                <span>{item.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
