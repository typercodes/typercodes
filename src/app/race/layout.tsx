import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live 1v1 Code Typing Races & Ghost Duels",
  description:
    "Challenge developers to real-time 1v1 programming typing duels or race recorded ghost cursors on real code snippets.",
  alternates: {
    canonical: "/race",
  },
};

export default function RaceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
