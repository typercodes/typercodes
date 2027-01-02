import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Global Code Typing Leaderboard",
  description:
    "Explore the fastest developer typing speeds across 40+ programming languages, time controls, and line modes. Watch top replays and race any ghost cursor.",
  alternates: {
    canonical: "/leaderboard",
  },
};

export default function LeaderboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
