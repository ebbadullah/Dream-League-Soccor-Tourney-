"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import gsap from "gsap";
import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { Crest } from "../components/Crest";
import { useSession } from "../session";
import { fixtures, formatMatchday, teamIds, teams, type Team } from "../league";

export default function FixturesPage() {
  const listRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<Team | "all">("all");
  const { scores, dataLoading, dataError } = useSession();

  const shown = fixtures.filter(
    (f) => filter === "all" || f.home === filter || f.away === filter
  );

  // Group fixtures by date (day number in Dec 2026 PKT)
  const groupedDays = Array.from(new Set(shown.map((f) => f.day))).sort((a, b) => a - b);

  useEffect(() => {
    if (!listRef.current) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        listRef.current,
        { opacity: 0.7, y: 6 },
        { opacity: 1, y: 0, duration: 0.25, ease: "power2.out", clearProps: "transform,opacity" }
      );
    });
    return () => media.revert();
  }, [filter]);

  return (
    <div>
      <PublicHeader />
      <main className="shell page-main">
        <div className="page-head">
          <div>
            <div className="kicker">
              <CalendarDays size={15} /> GROUP STAGE SCHEDULE · PKT
            </div>
            <h1>Fixtures</h1>
            <p className="page-sub">
              All times in Pakistan Standard Time (PKT). Scores appear only after official publication.
            </p>
          </div>
          <div className="page-filter">
            <label htmlFor="team-filter" className="sr-only">
              Filter by team
            </label>
            <select
              id="team-filter"
              aria-label="Filter fixtures by team"
              value={filter}
              onChange={(e) => setFilter(e.target.value as Team | "all")}
            >
              <option value="all">All teams</option>
              {teamIds.map((id) => (
                <option key={id} value={id}>
                  {teams[id]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {dataError && (
          <p className="alert-banner error" role="alert">
            {dataError}
          </p>
        )}

        {dataLoading ? (
          <div className="panel-card">Loading fixtures…</div>
        ) : groupedDays.length === 0 ? (
          <div className="panel-card">No fixtures match the selected team.</div>
        ) : (
          <div ref={listRef} className="day-groups">
            {groupedDays.map((day) => {
              const dayMatches = shown.filter((f) => f.day === day);
              return (
                <section key={day} className="day-group" aria-label={formatMatchday(day, true)}>
                  <div className="day-group-head">
                    <h2>{formatMatchday(day, true)}</h2>
                    <span className="count">
                      {dayMatches.length} {dayMatches.length === 1 ? "match" : "matches"}
                    </span>
                  </div>
                  <div className="match-list">
                    {dayMatches.map((f) => {
                      const s = scores.find((r) => r.match_id === f.id);
                      const isFinal = Boolean(s);
                      return (
                        <article className="match" key={f.id}>
                          <div className="match-meta">
                            <span>M{String(f.id).padStart(2, "0")}</span>
                            <time dateTime={new Date(f.at).toISOString()}>
                              {f.time} PKT
                            </time>
                            <span className={isFinal ? "status-pill final" : "status-pill scheduled"}>
                              {isFinal ? "Final" : "Scheduled"}
                            </span>
                          </div>
                          <div className="match-teams">
                            <span>
                              <Crest id={f.home} size={30} />
                              {teams[f.home]}
                            </span>
                            <b>{s ? `${s.home_goals} : ${s.away_goals}` : "VS"}</b>
                            <span>
                              {teams[f.away]}
                              <Crest id={f.away} size={30} />
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
