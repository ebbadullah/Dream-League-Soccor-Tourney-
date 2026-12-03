"use client";

import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { TeamShell } from "../../components/TeamShell";
import { Crest } from "../../components/Crest";
import { useSession } from "../../session";
import { bracket, fixtures, teams } from "../../league";

export default function TeamFixturesPage() {
  const { ownRequest, scores, adjustments, dataLoading } = useSession();

  if (ownRequest?.status !== "approved") {
    return (
      <TeamShell>
        <div className="panel-card">
          <h1>My Fixtures</h1>
          <p className="muted-copy">
            Your team fixtures will unlock once an organizer approves your team request.
          </p>
          <div className="form-actions">
            <Link href="/team/" className="button primary">
              <ArrowLeft size={16} /> Back to Team Dashboard
            </Link>
          </div>
        </div>
      </TeamShell>
    );
  }

  const teamId = ownRequest.team;
  const groupMatches = fixtures.filter(
    (f) => f.home === teamId || f.away === teamId
  );
  const knockoutMatches = bracket(scores, adjustments).filter(
    (f) => f.home === teamId || f.away === teamId
  );
  const allTeamMatches = [...groupMatches, ...knockoutMatches];

  return (
    <TeamShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <CalendarDays size={15} /> {teams[teamId].toUpperCase()} · PKT
          </div>
          <h1>My Fixtures</h1>
          <p className="page-sub">
            All scheduled and completed matches for {teams[teamId]}.
          </p>
        </div>
        <Link href="/team/" className="button secondary">
          <ArrowLeft size={16} /> Team Overview
        </Link>
      </div>

      {dataLoading ? (
        <div className="panel-card">Loading fixtures…</div>
      ) : (
        <div className="match-list">
          {allTeamMatches.map((f) => {
            const s = scores.find((r) => r.match_id === f.id);
            const isFinal = Boolean(s);
            const label =
              "title" in f ? f.title : `M${String(f.id).padStart(2, "0")}`;
            return (
              <article className="match" key={f.id}>
                <div className="match-meta">
                  <span>{label}</span>
                  <time>
                    {f.day} Dec 2026 · {f.time} PKT
                  </time>
                  <span
                    className={isFinal ? "status-pill final" : "status-pill scheduled"}
                  >
                    {isFinal ? "Final" : "Scheduled"}
                  </span>
                </div>
                <div className="match-teams">
                  <span>
                    {f.home && <Crest id={f.home} size={30} />}
                    {f.home ? teams[f.home] : "TBD"}
                  </span>
                  <b>{s ? `${s.home_goals} : ${s.away_goals}` : "VS"}</b>
                  <span>
                    {f.away ? teams[f.away] : "TBD"}
                    {f.away && <Crest id={f.away} size={30} />}
                  </span>
                </div>
                {s?.shootout_winner && (
                  <p className="compact">
                    {teams[s.shootout_winner]} won on penalties
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </TeamShell>
  );
}
