import Link from "next/link";
import { Crown } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="shell footer">
      <div className="footer-brand">
        <span>
          <Crown size={17} /> DREAM LEAGUE SOCCOR
        </span>
        <small>Season 01 · 04–14 Dec 2026 · PKT</small>
      </div>
      <nav className="footer-links" aria-label="Footer">
        <Link href="/fixtures/">Fixtures</Link>
        <Link href="/standings/">Standings</Link>
        <Link href="/knockouts/">Knockouts</Link>
        <Link href="/news/">News</Link>
        <Link href="/rules/">Rules</Link>
      </nav>
    </footer>
  );
}
