"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Crown,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { useSession } from "../session";

export function TeamShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    hasSupabase,
    user,
    authLoading,
    organizer,
    ownRequest,
    accountError,
    signOut,
  } = useSession();

  const isApproved = ownRequest?.status === "approved";

  async function handleSignOut() {
    setMenuOpen(false);
    await signOut();
    router.push("/");
  }

  return (
    <div>
      <header className="top">
        <div className="shell top-inner">
          <Link
            className="brand"
            href="/team/"
            aria-label="Team Dashboard home"
            onClick={() => setMenuOpen(false)}
          >
            <span className="brand-mark">
              <Crown size={19} />
            </span>
            <span className="brand-copy">
              TEAM PORTAL
              <small>DREAM LEAGUE · S1</small>
            </span>
          </Link>

          <nav className="nav desktop-nav" aria-label="Team navigation">
            <Link
              href="/team/"
              className={pathname === "/team/" ? "nav-active" : undefined}
            >
              Dashboard
            </Link>
            {isApproved && (
              <Link
                href="/team/fixtures/"
                className={
                  pathname.startsWith("/team/fixtures") ? "nav-active" : undefined
                }
              >
                My Fixtures
              </Link>
            )}
            <Link href="/">Public Site</Link>
          </nav>

          <div className="top-actions">
            {user && (
              <button
                type="button"
                className="button secondary compact-btn desktop-only-btn"
                onClick={() => void handleSignOut()}
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            )}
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
          <nav className="mobile-drawer" aria-label="Mobile team navigation">
            <div className="shell mobile-drawer-inner">
              <Link
                href="/team/"
                className={
                  pathname === "/team/" ? "mobile-nav-link active" : "mobile-nav-link"
                }
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              {isApproved && (
                <Link
                  href="/team/fixtures/"
                  className={
                    pathname.startsWith("/team/fixtures")
                      ? "mobile-nav-link active"
                      : "mobile-nav-link"
                  }
                  onClick={() => setMenuOpen(false)}
                >
                  My Fixtures
                </Link>
              )}
              <Link
                href="/"
                className="mobile-nav-link"
                onClick={() => setMenuOpen(false)}
              >
                Public Site
              </Link>
              {user && (
                <button
                  type="button"
                  className="button secondary full-btn mobile-drawer-cta"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut size={15} />
                  <span>Sign out</span>
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="shell page-main team-main">
        {!hasSupabase ? (
          <div className="panel-card">
            <h1>Team Dashboard</h1>
            <p className="muted-copy">
              Team registration and dashboards require a live Supabase connection.
            </p>
            <div className="form-actions">
              <Link href="/" className="button secondary">
                Back to Public Site
              </Link>
            </div>
          </div>
        ) : authLoading ? (
          <div className="panel-card">Checking your account…</div>
        ) : !user ? (
          <div className="panel-card">
            <div className="kicker">
              <LayoutDashboard size={15} /> TEAM ACCESS
            </div>
            <h1>Sign in required</h1>
            <p className="muted-copy">
              Sign in or register an account to select your team and view your dashboard.
            </p>
            <div className="form-actions">
              <Link href="/login/" className="button primary">
                Go to Team Login
              </Link>
              <Link href="/" className="button secondary">
                Public Site
              </Link>
            </div>
          </div>
        ) : organizer ? (
          <div className="panel-card">
            <div className="kicker">
              <ShieldCheck size={15} /> ORGANIZER ACCOUNT
            </div>
            <h1>Organizer Signed In</h1>
            <p className="muted-copy">
              You are signed in with an organizer account ({user.email}). Use the Organizer Dashboard to manage requests and scores.
            </p>
            <div className="form-actions">
              <Link href="/admin/" className="button primary">
                Open Organizer Dashboard
              </Link>
              <Link href="/" className="button secondary">
                Public Site
              </Link>
            </div>
          </div>
        ) : (
          <>
            {accountError && (
              <p className="alert-banner error" role="alert">
                {accountError}
              </p>
            )}
            {children}
          </>
        )}
      </main>
    </div>
  );
}
