import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Team Dashboard | Dream League Soccor Season 1",
  robots: { index: false, follow: false },
};

export default function TeamLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
