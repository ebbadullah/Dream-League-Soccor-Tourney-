"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { db } from "../db";
import { useSession } from "../session";

export default function LoginPage() {
  const router = useRouter();
  const { hasSupabase, user, organizer, authLoading } = useSession();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;
    router.replace(organizer ? "/admin/" : "/team/");
  }, [authLoading, user, organizer, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || busy) return;

    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");

    setBusy(true);
    setMessage("");
    setIsError(false);

    try {
      if (mode === "register") {
        const { data, error } = await db.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/team/` },
        });
        if (error) {
          setIsError(true);
          setMessage(error.message);
          return;
        }
        if (data.session) {
          router.replace("/team/");
        } else {
          setMessage(
            "Account created. Check your email to confirm your account, then sign in to select your team."
          );
        }
      } else {
        const { data, error } = await db.auth.signInWithPassword({ email, password });
        if (error) {
          setIsError(true);
          setMessage(error.message);
          return;
        }
        const signedInUser = data.user;
        if (signedInUser) {
          const role = await db
            .from("organizers")
            .select("user_id")
            .eq("user_id", signedInUser.id)
            .maybeSingle();
          router.replace(role.data ? "/admin/" : "/team/");
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PublicHeader />
      <main className="shell page-main narrow-main">
        <div className="page-head">
          <div>
            <div className="kicker">
              <LockKeyhole size={15} /> SEASON 01 ACCESS
            </div>
            <h1>{mode === "login" ? "Team Login" : "Create Account"}</h1>
            <p className="page-sub">
              {mode === "login"
                ? "Sign in to open your Team Dashboard or Organizer Dashboard."
                : "Step 1 of 4: Create your account, then choose and submit your team."}
            </p>
          </div>
        </div>

        {!hasSupabase ? (
          <div className="panel-card">
            <p className="muted-copy">
              Supabase is not configured in this environment. Team registration and organizer authentication require a Supabase connection.
            </p>
            <div className="form-actions">
              <Link href="/admin/" className="button secondary">
                Open Demo Organizer <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        ) : user && !authLoading ? (
          <div className="panel-card">
            <p className="muted-copy">Signed in as {user.email}. Redirecting…</p>
            <div className="form-actions">
              <Link href={organizer ? "/admin/" : "/team/"} className="button primary">
                {organizer ? "Organizer Dashboard" : "My Dashboard"} <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="panel-card">
            <div className="tabs" role="tablist" aria-label="Account mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                aria-pressed={mode === "login"}
                onClick={() => {
                  setMode("login");
                  setMessage("");
                  setIsError(false);
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                aria-pressed={mode === "register"}
                onClick={() => {
                  setMode("register");
                  setMessage("");
                  setIsError(false);
                }}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Email
                <input name="email" type="email" autoComplete="email" required />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={mode === "register" ? 8 : undefined}
                  required
                />
              </label>
              <button className="button primary full-btn" disabled={busy}>
                {busy
                  ? "Please wait…"
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>
            </form>

            {message && (
              <p
                className={isError ? "alert-banner error" : "alert-banner success"}
                role="status"
              >
                {message}
              </p>
            )}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
