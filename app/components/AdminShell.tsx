"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  CalendarCheck,
  ClipboardList,
  Crown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Scale,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import { db } from "../db";
import { demoSeed } from "../demo";
import { useSession } from "../session";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const {
    hasSupabase,
    user,
    authLoading,
    organizer,
    requests,
    accountError,
    saveDemoData,
    signOut,
  } = useSession();

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  const navItems = [
    { label: "Overview", href: "/admin/", icon: LayoutDashboard },
    {
      label: "Team Requests",
      href: "/admin/requests/",
      icon: UserCheck,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { label: "Matchday Results", href: "/admin/results/", icon: CalendarCheck },
    { label: "Points Adjustments", href: "/admin/adjustments/", icon: Scale },
    { label: "Newsroom", href: "/admin/news/", icon: Newspaper },
    { label: "Standings Export", href: "/admin/export/", icon: Award },
  ];

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setLoginError("");
    try {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) setLoginError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  // Unauthenticated state (when Supabase is connected)
  if (hasSupabase && !authLoading && !user) {
    return (
      <div className="admin-auth-wrap">
        <header className="top">
          <div className="shell top-inner">
            <Link className="brand" href="/">
              <span className="brand-mark">
                <Crown size={20} />
              </span>
              <span>
                ORGANIZER
                <small>DREAM LEAGUE · S1</small>
              </span>
            </Link>
            <Link href="/" className="button secondary">
              Public Site
            </Link>
          </div>
        </header>
        <main className="shell page-main narrow-main">
          <div className="panel-card">
            <div className="kicker">ORGANIZER ACCESS</div>
            <h1>Organizer Sign In</h1>
            <p className="muted-copy">
              Sign in with an authorized organizer account to manage team requests, matchday results, and standings.
            </p>
            <form onSubmit={handleLogin}>
              <label>
                Email
                <input name="email" type="email" autoComplete="email" required />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="button primary full-btn" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
            {loginError && (
              <p className="alert-banner error" role="alert">
                {loginError}
              </p>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Access denied state for non-organizer team accounts
  if (hasSupabase && !authLoading && user && !organizer) {
    return (
      <div className="admin-auth-wrap">
        <header className="top">
          <div className="shell top-inner">
            <Link className="brand" href="/">
              <span className="brand-mark">
                <Crown size={20} />
              </span>
              <span>
                DREAM LEAGUE
                <small>SOCCOR · SEASON 1</small>
              </span>
            </Link>
            <button
              type="button"
              className="button secondary"
              onClick={() => void handleSignOut()}
            >
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </header>
        <main className="shell page-main narrow-main">
          <div className="panel-card access-denied-card" role="alert">
            <div className="kicker error-kicker">
              <ShieldAlert size={16} /> ACCESS DENIED
            </div>
            <h1>Organizer Access Required</h1>
            <p className="muted-copy">
              The account <strong>{user.email}</strong> does not have organizer permissions. Team accounts cannot approve requests, publish scores, or adjust points.
            </p>
            <div className="form-actions">
              <Link href="/team/" className="button primary">
                Go to Team Dashboard
              </Link>
              <Link href="/" className="button secondary">
                Public Site
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      {/* Desktop Sidebar */}
      <aside className="admin-sidebar" aria-label="Organizer navigation">
        <div className="sidebar-brand">
          <Link className="brand" href="/admin/">
            <span className="brand-mark">
              <Crown size={20} />
            </span>
            <span>
              ORGANIZER
              <small>DREAM LEAGUE · S1</small>
            </span>
          </Link>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin/"
                ? pathname === "/admin/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "sidebar-link active" : "sidebar-link"}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link href="/" className="sidebar-link">
            <ExternalLink size={17} />
            <span>Public Site</span>
          </Link>
          {user && (
            <button
              type="button"
              className="sidebar-link signout-btn"
              onClick={() => void handleSignOut()}
            >
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Header & Drawer */}
      <div className="admin-content-wrap">
        <header className="admin-mobile-top">
          <div className="admin-mobile-bar">
            <Link className="brand" href="/admin/">
              <span className="brand-mark">
                <Crown size={18} />
              </span>
              <span>
                ORGANIZER
                <small>SEASON 1</small>
              </span>
            </Link>
            <div className="top-actions">
              <Link href="/admin/requests/" className="button portal compact-btn">
                <ClipboardList size={15} />
                <span>Requests ({pendingCount})</span>
              </Link>
              <button
                type="button"
                className="menu"
                onClick={() => setMobileNavOpen((prev) => !prev)}
                aria-label={mobileNavOpen ? "Close organizer menu" : "Open organizer menu"}
                aria-expanded={mobileNavOpen}
              >
                {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {mobileNavOpen && (
            <nav className="admin-mobile-nav" aria-label="Mobile organizer navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin/"
                    ? pathname === "/admin/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={active ? "sidebar-link active" : "sidebar-link"}
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="nav-badge">{item.badge}</span>
                    )}
                  </Link>
                );
              })}
              <Link
                href="/"
                className="sidebar-link"
                onClick={() => setMobileNavOpen(false)}
              >
                <ExternalLink size={17} />
                <span>Public Site</span>
              </Link>
              {user && (
                <button
                  type="button"
                  className="sidebar-link signout-btn"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut size={17} />
                  <span>Sign out</span>
                </button>
              )}
            </nav>
          )}
        </header>

        <main className="admin-main">
          {!hasSupabase && (
            <div className="demo-notice">
              Demo organizer mode · changes stay in this browser tab.{" "}
              <button
                type="button"
                className="button secondary compact-btn"
                onClick={() => saveDemoData(demoSeed, [])}
              >
                Reset demo
              </button>
            </div>
          )}

          {accountError && (
            <p className="alert-banner error" role="alert">
              {accountError}
            </p>
          )}

          {authLoading ? (
            <div className="panel-card">Checking organizer session…</div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
