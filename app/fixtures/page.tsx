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
  const pageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<Team | "all">("all");
  const { scores, dataLoading, dataError } = useSession();

  const shown = fixtures.filter(
    (f) => filter === "all" || f.home === filter || f.away === filter
  );
  const groupedDays = Array.from(new Set(shown.map((f) => f.day))).sort((a, b) => a - b);

  useEffect(() => {
    if (!pageRef.current) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".sub-hero-stagger", {
        y: 16,
        opacity: 0.01,
        duration: 0.55,
        stagger: 0.07,
        ease: "power3.out",
        immediateRender: false,
        clearProps: "transform,opacity",
      });
    }, pageRef);
    return () => media.revert();
  }, []);

  useEffect(() => {
    if (!listRef.current) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        ".day-group",
        { opacity: 0.4, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.35,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    });
    return () => media.revert();
  }, [filter]);

  return (
    <div ref={pageRef}>
      <PublicHeader />
      <main className="shell page-main">
        <section className="sub-hero-banner">
          <div className="page-head">
            <div>
              <div className="kicker sub-hero-stagger">
                <CalendarDays size={15} /> GROUP STAGE SCHEDULE · PKT
              </div>
              <h1 className="sub-hero-stagger">Fixtures</h1>
              <p className="page-sub sub-hero-stagger">
                All times in Pakistan Standard Time (PKT). Scores appear only after official publication.
              </p>
            </div>
            <div className="page-filter sub-hero-stagger">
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
        </section>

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
                    <span className="bento-tag">
                      {dayMatches.length} {dayMatches.length === 1 ? "match" : "matches"}
                    </span>
                  </div>
                  <div className="match-list">
                    {dayMatches.map((f) => {
                      const s = scores.find((r) => r.match_id === f.id);
                      const isFinal = Boolean(s);
                      return (
                        <article className="match match-pro" key={f.id}>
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
