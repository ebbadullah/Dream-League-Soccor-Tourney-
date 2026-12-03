import type { Metadata } from "next";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource-variable/space-grotesk";
import "./style.css";
import { SessionProvider } from "./session";

export const metadata: Metadata = {
  title: "Dream League Soccor Season 1",
  description:
    "Dream League Soccer Season 01 tournament platform: fixtures, standings, team dashboard, and organizer controls.",
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
