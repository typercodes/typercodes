import type { Metadata } from "next";
import { TypingTest } from "@/components/TypingTest";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return <TypingTest />;
}
