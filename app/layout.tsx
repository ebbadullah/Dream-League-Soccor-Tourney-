import type { Metadata } from "next";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource-variable/space-grotesk";
import "./style.css";

export const metadata: Metadata = {
  title: "Dream League Soccor Season 1",
  description: "Dream League Soccer Season 01 fixtures, standings and team portal.",
};

export default function Layout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
