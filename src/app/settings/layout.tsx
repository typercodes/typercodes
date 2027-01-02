import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings, Themes & Fonts",
  description:
    "Customize your typing test experience with 102 themes, 40 coding fonts, Tape Mode, mechanical keyboard audio packs, and shareable preset codes.",
  alternates: {
    canonical: "/settings",
  },
};

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
