"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  CircleHelp,
  Crown,
  Flame,
  Radio,
  Shield,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PublicHeader } from "./components/PublicHeader";
import { PublicFooter } from "./components/PublicFooter";
import { Crest } from "./components/Crest";
import { LiveCountdown } from "./components/LiveCountdown";
import { useSession } from "./session";
import { bracket, fixtures, standings, teamIds, teams } from "./league";

gsap.registerPlugin(ScrollTrigger);

export default function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { scores, adjustments, hasSupabase } = useSession();

  useEffect(() => {
    if (!rootRef.current) return;
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Hero Poster Entrance Timeline
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.fromTo(
        ".poster-eyebrow",
        { y: -16, opacity: 0.01 },
        { y: 0, opacity: 1, duration: 0.6, clearProps: "transform,opacity" }
      )
        .fromTo(
          ".headline-line > span",
          { yPercent: 115, rotate: 2 },
          { yPercent: 0, rotate: 0, stagger: 0.14, duration: 1, clearProps: "transform" },
          "-=0.35"
        )
        .fromTo(
          ".hero-slash-path",
          { strokeDashoffset: 320 },
          { strokeDashoffset: 0, duration: 0.9, ease: "power2.out" },
          "-=0.6"
        )
        .fromTo(
          ".poster-stagger",
          { y: 20, opacity: 0.01 },
          { y: 0, opacity: 1, stagger: 0.09, duration: 0.65, clearProps: "transform,opacity" },
          "-=0.55"
        );

      // 2. Realistic Soft Volumetric Stadium Floodlight Breathing
      gsap.to(".floodlight-left", {
        opacity: 0.85,
        scale: 1.08,
        duration: 4.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(".floodlight-right", {
        opacity: 0.75,
        scale: 1.12,
        duration: 5.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 1.2,
      });

      gsap.fromTo(
        ".stadium-spark",
        { y: 20, opacity: 0 },
        {
          y: -120,
          opacity: 0.65,
          duration: 3.2,
          stagger: { each: 0.25, repeat: -1, yoyo: true },
          ease: "sine.inOut",
        }
      );

      gsap.to(".scroll-cue", {
        y: 6,
        repeat: -1,
        yoyo: true,
        duration: 1.1,
        ease: "sine.inOut",
      });

      // 3. Continuous Broadcast Ticker
      gsap.to(".ticker-track", {
        xPercent: -50,
        repeat: -1,
        duration: 24,
        ease: "none",
      });

      // 4. ScrollTrigger: Parallax Hero Backdrop & Giant Watermark Scrub
      gsap.to(".poster-art", {
        scale: 1.12,
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: ".poster-hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      gsap.to(".poster-watermark", {
        xPercent: -14,
        ease: "none",
        scrollTrigger: {
          trigger: ".poster-hero",
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      });

      // 5. ScrollTrigger: Next Kickoff Clash
      gsap.from(".clash-left", {
        x: -36,
        opacity: 0.01,
        duration: 0.75,
        ease: "power3.out",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".clash-banner",
          start: "top 84%",
          once: true,
        },
      });
      gsap.from(".clash-right", {
        x: 36,
        opacity: 0.01,
        duration: 0.75,
        ease: "power3.out",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".clash-banner",
          start: "top 84%",
          once: true,
        },
      });
      gsap.from(".clash-vs", {
        scale: 0.6,
        rotate: -45,
        opacity: 0.01,
        duration: 0.65,
        ease: "back.out(1.7)",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".clash-banner",
          start: "top 84%",
          once: true,
        },
      });

      // 6. ScrollTrigger: Contenders Trading Cards
      gsap.from(".card-contender", {
        y: 34,
        scale: 0.94,
        opacity: 0.01,
        duration: 0.65,
        stagger: 0.07,
        ease: "power3.out",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".contenders-grid",
          start: "top 84%",
          once: true,
        },
      });

      // 7. ScrollTrigger: Qualifying Race Bars + Roadmap Steps
      gsap.from(".race-bar-fill", {
        scaleX: 0,
        transformOrigin: "left center",
        duration: 0.9,
        stagger: 0.1,
        ease: "power3.out",
        immediateRender: false,
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".race-card",
          start: "top 84%",
          once: true,
        },
      });

      gsap.from(".roadmap-step", {
        x: -20,
        opacity: 0.01,
        duration: 0.6,
        stagger: 0.12,
        ease: "power2.out",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".roadmap-card",
          start: "top 84%",
          once: true,
        },
      });

      // 8. ScrollTrigger: Quick Access Command Cards
      gsap.from(".cmd-tile", {
        y: 22,
        opacity: 0.01,
        duration: 0.55,
        stagger: 0.08,
        ease: "power2.out",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".cmd-grid",
          start: "top 88%",
          once: true,
        },
      });
    }, rootRef);

    return () => media.revert();
  }, []);

  const knockout = bracket(scores, adjustments);
  const rows = standings(scores, adjustments);
  const playedGroup = scores.filter((s) => s.match_id <= 15).length;
  const totalPlayed = scores.length;
  const nextGroup = fixtures.find((f) => !scores.some((s) => s.match_id === f.id));
  const nextKnockout = knockout.find((f) => !scores.some((s) => s.match_id === f.id));
  const upcoming = nextGroup ?? nextKnockout;

  const finale = knockout[2];
  const finalScore = scores.find((s) => s.match_id === 18);
  const champion = finalScore
    ? finalScore.home_goals === finalScore.away_goals
      ? finalScore.shootout_winner
      : finalScore.home_goals > finalScore.away_goals
        ? finale.home
        : finale.away
    : null;

  const maxPts = Math.max(1, ...rows.map((r) => r.pts));
  const upcomingHomeLabel =
    upcoming && upcoming.home
      ? teams[upcoming.home]
      : upcoming && "homeLabel" in upcoming
        ? upcoming.homeLabel
        : "TBD";
  const upcomingAwayLabel =
    upcoming && upcoming.away
      ? teams[upcoming.away]
      : upcoming && "awayLabel" in upcoming
        ? upcoming.awayLabel
        : "TBD";

  const upcomingAt =
    upcoming && "at" in upcoming
      ? upcoming.at
      : upcoming
        ? Date.UTC(2026, 11, upcoming.day, 16, 20)
        : fixtures[0].at;

  const tickerText = `SEASON 01 · 04–14 DEC 2026 (PKT) · RS 600 WINNER'S PRIZE · 06 CLUBS · 18 MATCHES · ${playedGroup}/15 GROUP PLAYED · TOP 4 QUALIFY FOR KNOCKOUTS`;

  return (
    <div ref={rootRef}>
      <PublicHeader />

      {/* Broadcast Ticker */}
      <div className="ticker-wrap" aria-hidden="true">
        <div className="ticker-track">
          {Array.from({ length: 6 }, (_, idx) => (
            <span key={idx}>
              <Radio size={13} /> {tickerText}
            </span>
          ))}
        </div>
      </div>

      {/* Full-Bleed Cinematic Stadium Poster Hero */}
      <section className="poster-hero">
        <div className="poster-art" aria-hidden="true" />
        <div className="poster-vignette" aria-hidden="true" />
        <div className="hero-grid-overlay" aria-hidden="true" />
        <div className="floodlight-left" aria-hidden="true" />
        <div className="floodlight-right" aria-hidden="true" />
        <div className="stadium-fx" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <i
              key={i}
              className="stadium-spark"
              style={{ left: `${14 + i * 10}%`, bottom: `${8 + (i % 4) * 10}%` }}
            />
          ))}
        </div>

        <div className="poster-watermark" aria-hidden="true">
          SEASON 01 · FLOODLIGHTS · PKT ·
        </div>

        <div className="shell poster-inner">
          <div className="eyebrow poster-eyebrow">
            <span /> 04–14 DEC 2026 <b>/</b> PAKISTAN STANDARD TIME
          </div>

          <h1 className="poster-title">
            <span className="headline-line">
              <span>DREAM LEAGUE</span>
            </span>
            <span className="headline-line">
              <span>
                <em className="headline-lime">SOCCOR S1</em>
              </span>
            </span>
          </h1>

          <svg
            className="hero-slash"
            viewBox="0 0 320 14"
            fill="none"
            aria-hidden="true"
          >
            <path
              className="hero-slash-path"
              d="M2 10C75 3 210 2 318 8"
              stroke="#d1fb53"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="320"
            />
          </svg>

          <p className="poster-lead poster-stagger">
            Six elite clubs. Fifteen round-robin clashes. Three floodlit knockout nights for the <strong>Rs 600</strong> Season 1 championship.
          </p>

          <div className="poster-actions poster-stagger">
            <Link href="/fixtures/" className="button primary">
              <CalendarDays size={18} /> View Fixtures
            </Link>
            <Link href="/standings/" className="button secondary">
              <Trophy size={18} /> Points Table
            </Link>
          </div>

          <div className="poster-stats poster-stagger" aria-label="Tournament overview">
            <div>
              <strong>04–14 DEC</strong>
              <span>Season Dates (PKT)</span>
            </div>
            <div>
              <strong>06 CLUBS</strong>
              <span>{totalPlayed}/18 Matches Played</span>
            </div>
            <div>
              <strong className="accent-text">RS 600</strong>
              <span>Winner’s Prize</span>
            </div>
          </div>

          <a href="#next-kickoff" className="scroll-cue poster-stagger">
            <ArrowDown size={15} /> Scroll to Matchday
          </a>
        </div>
      </section>

      <main className="shell page-main">
        {!hasSupabase && (
          <p className="demo-notice">
            Demo mode active · Connect Supabase for live tournament accounts and official scores.
          </p>
        )}

        {/* Section 2: Unified Countdown + Next Kickoff Clash Banner */}
        <section id="next-kickoff" className="clash-banner" aria-label="Next kickoff">
          {champion ? (
            <div className="clash-champion">
              <div className="ticket-head">
                <span className="spotlight-label">
                  <Crown size={16} /> SEASON 01 CHAMPION
                </span>
                <span className="status-pill final">Official</span>
              </div>
              <div className="stage-champion">
                <div className="crest-halo">
                  <Crest id={champion} size={52} />
                </div>
                <div>
                  <h2>{teams[champion]}</h2>
                  <p className="muted-copy">
                    Crowned Champions of Dream League Soccor Season 1
                  </p>
                </div>
              </div>
              <Link href="/knockouts/" className="button primary">
                View Final Bracket <ArrowRight size={16} />
              </Link>
            </div>
          ) : upcoming ? (
            <>
              <div className="ticket-head">
                <span className="spotlight-label">
                  <Flame size={16} /> NEXT KICKOFF · M{String(upcoming.id).padStart(2, "0")}
                </span>
                <span className="status-pill scheduled">Scheduled</span>
              </div>

              <LiveCountdown
                targetAt={upcomingAt}
                label={totalPlayed === 0 ? "TOURNAMENT KICKOFF IN" : "NEXT KICKOFF IN"}
              />

              <div className="clash-divider" aria-hidden="true" />

              <div className="clash-stage">
                <div className="clash-side clash-left">
                  <div className="crest-halo">
                    {upcoming.home ? <Crest id={upcoming.home} size={46} /> : <Shield size={26} />}
                  </div>
                  <div>
                    <span className="clash-role">HOME</span>
                    <strong>{upcomingHomeLabel}</strong>
                  </div>
                </div>

                <div className="clash-center">
                  <span className="vs-diamond clash-vs">
                    <b>VS</b>
                  </span>
                  <time>
                    {upcoming.day} Dec · {upcoming.time} PKT
                  </time>
                </div>

                <div className="clash-side right clash-right">
                  <div>
                    <span className="clash-role">AWAY</span>
                    <strong>{upcomingAwayLabel}</strong>
                  </div>
                  <div className="crest-halo">
                    {upcoming.away ? <Crest id={upcoming.away} size={46} /> : <Shield size={26} />}
                  </div>
                </div>
              </div>

              <div className="ticket-foot">
                <span className="muted-copy">
                  {upcoming.id <= 15 ? "Group Stage · Round Robin" : "Elimination Stage"}
                </span>
                <Link href="/fixtures/" className="inline-link">
                  Full Fixtures Schedule <ArrowRight size={15} />
                </Link>
              </div>
            </>
          ) : null}
        </section>

        {/* Section 3: Six Contenders Trading Cards */}
        <section className="roster-section" aria-label="Competing clubs">
          <div className="section-title">
            <div>
              <div className="kicker">
                <Users size={15} /> THE SIX CONTENDERS
              </div>
              <h2>Season 1 Lineup</h2>
            </div>
            <Link href="/login/" className="inline-link">
              Team Login <ArrowRight size={15} />
            </Link>
          </div>

          <div className="contenders-grid">
            {teamIds.map((id, idx) => {
              const row = rows.find((r) => r.id === id)!;
              const rank = rows.findIndex((r) => r.id === id) + 1;
              return (
                <div key={id} className="card-contender">
                  <div className="contender-top">
                    <span className="club-num">0{idx + 1}</span>
                    <span className="contender-rank">
                      {playedGroup || adjustments.length ? `#${rank}` : "SEED"}
                    </span>
                  </div>
                  <div className="contender-crest">
                    <Crest id={id} size={44} />
                  </div>
                  <strong className="roster-name">{teams[id]}</strong>
                  <span className="roster-pts">
                    {row.pts} pts · {row.p}P
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: Tournament Pulse */}
        <section className="pulse-grid" aria-label="Standings and tournament roadmap">
          <div className="panel-card race-card">
            <div className="section-row">
              <div>
                <div className="kicker">
                  <Trophy size={15} /> TOP 4 QUALIFYING RACE
                </div>
                <h2>Points Table</h2>
              </div>
              <Link href="/standings/" className="button secondary compact-btn">
                Full Table <ArrowRight size={14} />
              </Link>
            </div>

            <div className="race-list">
              {rows.slice(0, 4).map((r, idx) => {
                const pct = Math.max(14, Math.round((r.pts / maxPts) * 100));
                return (
                  <div key={r.id} className="race-row">
                    <div className="race-row-head">
                      <span className="race-rank">0{idx + 1}</span>
                      <Crest id={r.id} size={24} />
                      <strong>{teams[r.id]}</strong>
                      <span className="race-pts">{r.pts} pts</span>
                    </div>
                    <div className="race-bar-track">
                      <div
                        className="race-bar-fill"
                        style={{ width: `${playedGroup || adjustments.length ? pct : 18}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel-card roadmap-card">
            <div className="section-row">
              <div>
                <div className="kicker">
                  <Swords size={15} /> ROAD TO THE FINAL
                </div>
                <h2>Tournament Format</h2>
              </div>
              <Link href="/knockouts/" className="button secondary compact-btn">
                Bracket <ArrowRight size={14} />
              </Link>
            </div>

            <ol className="roadmap-list">
              <li className="roadmap-step">
                <span className="roadmap-badge">04–11 DEC</span>
                <div>
                  <strong>Group Stage (15 Matches)</strong>
                  <p className="muted-copy">
                    9:20 PM &amp; 10:20 PM PKT. Win = 3 pts, Draw = 1 pt.
                  </p>
                </div>
              </li>
              <li className="roadmap-step">
                <span className="roadmap-badge">12–13 DEC</span>
                <div>
                  <strong>Semi-Finals (1v4 &amp; 2v3)</strong>
                  <p className="muted-copy">
                    Top 4 advance. Tied knockouts go to penalty shootouts.
                  </p>
                </div>
              </li>
              <li className="roadmap-step">
                <span className="roadmap-badge gold">14 DEC</span>
                <div>
                  <strong>Grand Final · Rs 600 Prize</strong>
                  <p className="muted-copy">
                    9:20 PM PKT under the floodlights for the Season 1 title.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* Section 5: Quick Command Strip */}
        <section className="cmd-grid" aria-label="Quick navigation">
          <Link href="/fixtures/" className="cmd-tile">
            <CalendarDays size={20} />
            <div>
              <strong>Fixtures</strong>
              <span>PKT schedule &amp; scores</span>
            </div>
            <ArrowRight size={16} />
          </Link>
          <Link href="/standings/" className="cmd-tile">
            <Trophy size={20} />
            <div>
              <strong>Points Table</strong>
              <span>Read-only live standings</span>
            </div>
            <ArrowRight size={16} />
          </Link>
          <Link href="/knockouts/" className="cmd-tile">
            <Swords size={20} />
            <div>
              <strong>Knockout Bracket</strong>
              <span>Semi-finals &amp; Final</span>
            </div>
            <ArrowRight size={16} />
          </Link>
          <Link href="/rules/" className="cmd-tile">
            <CircleHelp size={20} />
            <div>
              <strong>Rules</strong>
              <span>Scoring &amp; club access</span>
            </div>
            <ArrowRight size={16} />
          </Link>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
