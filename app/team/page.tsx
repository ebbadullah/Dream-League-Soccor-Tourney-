"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  RefreshCw,
  Send,
  Trophy,
  XCircle,
} from "lucide-react";
import { TeamShell } from "../components/TeamShell";
import { Crest } from "../components/Crest";
import { db } from "../db";
import { useSession } from "../session";
import {
  fixtures,
  standings,
  teamIds,
  teams,
  type Team,
} from "../league";

const onboardingSteps = [
  "Create account",
  "Select team",
  "Review & submit",
  "Approval status",
];

export default function TeamDashboardPage() {
  const { user, ownRequest, scores, adjustments, refreshAccount } = useSession();
  const [selectedTeam, setSelectedTeam] = useState<Team | "">("");
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function submitRequest() {
    if (!db || !user || !selectedTeam || busy) return;
    setBusy(true);
    setFeedback("");
    setErrorMsg("");
    try {
      const { error } = await db
        .from("team_requests")
        .insert({ user_id: user.id, team: selectedTeam });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await refreshAccount();
      setFeedback("Your team request has been submitted to the organizer.");
    } catch {
      setErrorMsg("Could not submit your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function checkStatus() {
    if (busy) return;
    setBusy(true);
    setFeedback("");
    setErrorMsg("");
    try {
      await refreshAccount();
    } finally {
      setBusy(false);
    }
  }

  // Approved Team Dashboard
  if (ownRequest?.status === "approved") {
    const teamId = ownRequest.team;
    const teamFixtures = fixtures.filter(
      (f) => f.home === teamId || f.away === teamId
    );
    const nextFixture = teamFixtures.find(
      (f) => !scores.some((s) => s.match_id === f.id)
    );
    const recentResults = teamFixtures
      .filter((f) => scores.some((s) => s.match_id === f.id))
      .slice(-3)
      .reverse();

    const rows = standings(scores, adjustments);
    const played = scores.filter((s) => s.match_id <= 15).length;
    const rankIndex = rows.findIndex((r) => r.id === teamId);
    const row = rows[rankIndex];
    const hasRank = played > 0 || adjustments.length > 0;

    return (
      <TeamShell>
        <section className="team-banner">
          <div className="team-banner-id">
            <Crest id={teamId} size={48} />
            <div>
              <div className="kicker">APPROVED CLUB</div>
              <h1>{teams[teamId]}</h1>
              <p className="muted-copy">{user?.email}</p>
            </div>
          </div>
          <Link href="/team/fixtures/" className="button primary">
            <CalendarDays size={16} /> My Fixtures
          </Link>
        </section>

        <section className="spotlight-card" aria-label="Next fixture">
          <div className="spotlight-head">
            <span className="spotlight-label">
              <Flame size={16} /> NEXT FIXTURE
            </span>
            {nextFixture && <span className="status-pill scheduled">Scheduled</span>}
          </div>
          {nextFixture ? (
            <>
              <div className="spotlight-match">
                <div className="spotlight-side">
                  <Crest id={nextFixture.home} size={34} />
                  <strong>{teams[nextFixture.home]}</strong>
                </div>
                <span className="vs-badge">VS</span>
                <div className="spotlight-side right">
                  <strong>{teams[nextFixture.away]}</strong>
                  <Crest id={nextFixture.away} size={34} />
                </div>
              </div>
              <div className="spotlight-foot">
                <span className="muted-copy">
                  M{String(nextFixture.id).padStart(2, "0")} · {nextFixture.day} Dec 2026 ·{" "}
                  {nextFixture.time} PKT
                </span>
                <Link href="/team/fixtures/" className="inline-link">
                  Full schedule <ArrowRight size={15} />
                </Link>
              </div>
            </>
          ) : (
            <p className="muted-copy">
              All group stage matches for {teams[teamId]} have been completed.
            </p>
          )}
        </section>

        <section className="panel-card" aria-label="Group position">
          <div className="section-row">
            <div>
              <div className="kicker">
                <Trophy size={15} /> GROUP POSITION
              </div>
              <h2>
                {hasRank ? `#${rankIndex + 1} in Standings` : "Season Not Started"}
              </h2>
            </div>
            {hasRank && rankIndex < 4 && (
              <span className="status-pill final">Top 4 Qualifying</span>
            )}
          </div>
          <div className="stat-strip">
            <div>
              <span>Played</span>
              <strong>{row.p}</strong>
            </div>
            <div>
              <span>Won</span>
              <strong>{row.w}</strong>
            </div>
            <div>
              <span>Drawn</span>
              <strong>{row.d}</strong>
            </div>
            <div>
              <span>Lost</span>
              <strong>{row.l}</strong>
            </div>
            <div>
              <span>GD</span>
              <strong>
                {row.gd > 0 ? "+" : ""}
                {row.gd}
              </strong>
            </div>
            <div>
              <span>Points</span>
              <strong className="accent-text">{row.pts}</strong>
            </div>
          </div>
        </section>

        <section className="panel-card" aria-label="Recent results">
          <div className="section-row">
            <div>
              <div className="kicker">MATCH HISTORY</div>
              <h2>Recent Results</h2>
            </div>
            <Link href="/team/fixtures/" className="inline-link">
              All my fixtures <ArrowRight size={15} />
            </Link>
          </div>
          {recentResults.length === 0 ? (
            <p className="muted-copy">No published results for {teams[teamId]} yet.</p>
          ) : (
            <div className="match-list">
              {recentResults.map((f) => {
                const s = scores.find((r) => r.match_id === f.id)!;
                const isHome = f.home === teamId;
                const gf = isHome ? s.home_goals : s.away_goals;
                const ga = isHome ? s.away_goals : s.home_goals;
                const outcome = gf > ga ? "W" : gf === ga ? "D" : "L";
                return (
                  <article className="match" key={f.id}>
                    <div className="match-meta">
                      <span>M{String(f.id).padStart(2, "0")}</span>
                      <time>
                        {f.day} Dec · {f.time} PKT
                      </time>
                      <span className="status-pill final">{outcome} · Final</span>
                    </div>
                    <div className="match-teams">
                      <span>
                        <Crest id={f.home} size={28} />
                        {teams[f.home]}
                      </span>
                      <b>
                        {s.home_goals} : {s.away_goals}
                      </b>
                      <span>
                        {teams[f.away]}
                        <Crest id={f.away} size={28} />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </TeamShell>
    );
  }

  // Onboarding / Status states (No request, Pending, Rejected)
  const activeStep = !ownRequest
    ? reviewing
      ? 2
      : 1
    : 3;

  return (
    <TeamShell>
      <div className="page-head">
        <div>
          <div className="kicker">TEAM ONBOARDING</div>
          <h1>Team Dashboard</h1>
          <p className="page-sub">Signed in as {user?.email}</p>
        </div>
      </div>

      <ol className="stepper" aria-label="Registration progress">
        {onboardingSteps.map((label, idx) => {
          const state =
            idx < activeStep ? "done" : idx === activeStep ? "active" : "upcoming";
          return (
            <li key={label} className={`step ${state}`}>
              <span className="step-num">{idx + 1}</span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      {!ownRequest && !reviewing && (
        <section className="panel-card">
          <div className="kicker">STEP 2 OF 4</div>
          <h2>Select Your Team</h2>
          <p className="muted-copy">
            Choose the club you represent in Dream League Soccor Season 1. You will review your choice before submitting.
          </p>
          <div className="team-picker-grid">
            {teamIds.map((id) => {
              const chosen = selectedTeam === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={chosen ? "team-pick-card selected" : "team-pick-card"}
                  onClick={() => {
                    setSelectedTeam(id);
                    setErrorMsg("");
                  }}
                >
                  <Crest id={id} size={36} />
                  <span>{teams[id]}</span>
                </button>
              );
            })}
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="button primary"
              disabled={!selectedTeam}
              onClick={() => setReviewing(true)}
            >
              Review Selection <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {!ownRequest && reviewing && selectedTeam && (
        <section className="panel-card">
          <div className="kicker">STEP 3 OF 4 · UNSENT REQUEST</div>
          <h2>Review &amp; Submit Request</h2>
          <p className="muted-copy">
            Your request has <strong>not</strong> been submitted yet. Confirm your team below and click Submit Request to send it to the organizer.
          </p>
          <div className="review-box">
            <Crest id={selectedTeam} size={44} />
            <div>
              <strong>{teams[selectedTeam]}</strong>
              <span className="status-pill unsent">Not yet submitted</span>
            </div>
          </div>
          {errorMsg && (
            <p className="alert-banner error" role="alert">
              {errorMsg}
            </p>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="button primary"
              disabled={busy}
              onClick={() => void submitRequest()}
            >
              <Send size={16} />
              {busy ? "Submitting…" : "Submit Request"}
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => setReviewing(false)}
            >
              Change Team
            </button>
          </div>
        </section>
      )}

      {ownRequest?.status === "pending" && (
        <section className="panel-card">
          <div className="kicker">
            <Clock size={15} /> STEP 4 OF 4 · REQUEST SUBMITTED
          </div>
          <h2>Awaiting organizer approval</h2>
          {feedback && (
            <p className="alert-banner success" role="status">
              <CheckCircle2 size={16} /> {feedback}
            </p>
          )}
          <div className="review-box">
            <Crest id={ownRequest.team} size={44} />
            <div>
              <strong>{teams[ownRequest.team]}</strong>
              <span className="status-pill scheduled">Pending</span>
            </div>
          </div>
          <p className="muted-copy">
            Your request for <strong>{teams[ownRequest.team]}</strong> has been received and is awaiting organizer approval. Once approved, your fixtures and club standings will appear here.
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => void checkStatus()}
            >
              <RefreshCw size={15} />
              {busy ? "Checking…" : "Refresh Status"}
            </button>
          </div>
        </section>
      )}

      {ownRequest?.status === "rejected" && (
        <section className="panel-card">
          <div className="kicker">
            <XCircle size={15} /> REQUEST STATUS
          </div>
          <h2>Request Rejected</h2>
          <div className="review-box">
            <Crest id={ownRequest.team} size={44} />
            <div>
              <strong>{teams[ownRequest.team]}</strong>
              <span className="status-pill rejected">Rejected</span>
            </div>
          </div>
          <p className="muted-copy">
            Your request for <strong>{teams[ownRequest.team]}</strong> was declined by the tournament organizer. Self-service resubmission is not supported for this account; please contact the organizer if you believe this was a mistake or need your status updated.
          </p>
          <div className="form-actions">
            <Link href="/" className="button secondary">
              View Public Tournament
            </Link>
          </div>
        </section>
      )}
    </TeamShell>
  );
}
