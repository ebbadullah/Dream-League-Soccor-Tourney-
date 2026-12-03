"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Crown,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { useSession } from "../session";

const navLinks = [
  { label: "Overview", href: "/" },
  { label: "Fixtures", href: "/fixtures/" },
  { label: "Standings", href: "/standings/" },
  { label: "Knockouts", href: "/knockouts/" },
  { label: "News", href: "/news/" },
  { label: "Rules", href: "/rules/" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, organizer, authLoading } = useSession();

  const accountHref = !user ? "/login/" : organizer ? "/admin/" : "/team/";
  const accountLabel = authLoading
    ? "Account"
    : !user
      ? "Team Login"
      : organizer
        ? "Organizer Dashboard"
        : "My Dashboard";
  const compactLabel = authLoading
    ? "Account"
    : !user
      ? "Login"
      : organizer
        ? "Admin"
        : "Dashboard";

  return (
    <header className="top">
      <div className="shell top-inner">
        <Link
          className="brand"
          href="/"
          aria-label="Dream League Soccor Season 1 home"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-mark">
            <Crown size={19} />
          </span>
          <span className="brand-copy">
            DREAM LEAGUE
            <small>SOCCOR · SEASON 1</small>
          </span>
        </Link>

        <nav className="nav desktop-nav" aria-label="Tournament">
          {navLinks.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "nav-active" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="top-actions">
          <Link
            href={accountHref}
            className="button portal header-account-btn"
            onClick={() => setMenuOpen(false)}
          >
            {organizer ? (
              <ShieldCheck size={15} />
            ) : user ? (
              <LayoutDashboard size={15} />
            ) : (
              <LockKeyhole size={15} />
            )}
            <span className="label-full">{accountLabel}</span>
            <span className="label-compact">{compactLabel}</span>
          </Link>
          <button
            type="button"
            className="menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="mobile-drawer" aria-label="Mobile tournament navigation">
          <div className="shell mobile-drawer-inner">
            {navLinks.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={active ? "mobile-nav-link active" : "mobile-nav-link"}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href={accountHref}
              className="button primary full-btn mobile-drawer-cta"
              onClick={() => setMenuOpen(false)}
            >
              {organizer ? (
                <ShieldCheck size={16} />
              ) : user ? (
                <LayoutDashboard size={16} />
              ) : (
                <LockKeyhole size={16} />
              )}
              <span>{accountLabel}</span>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
