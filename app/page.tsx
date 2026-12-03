"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CircleHelp,
  Crown,
  Flame,
  Pause,
  Play,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import gsap from "gsap";
import { PublicHeader } from "./components/PublicHeader";
import { PublicFooter } from "./components/PublicFooter";
import { Crest } from "./components/Crest";
import { useSession } from "./session";
import { bracket, fixtures, standings, teamIds, teams } from "./league";

export default function HomePage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const [motion, setMotion] = useState(true);
  const { scores, adjustments, hasSupabase } = useSession();

  useEffect(() => {
    if (!motion || !heroRef.current) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        ".headline-line > span",
        { yPercent: 100, rotate: 3 },
        {
          yPercent: 0,
          rotate: 0,
          stagger: 0.14,
          duration: 0.9,
          ease: "power4.out",
          clearProps: "transform",
        }
      );
      gsap.to(".headline-glint", {
        backgroundPosition: "-170% 0",
        repeat: -1,
        duration: 3.2,
        ease: "none",
      });
      gsap.fromTo(
        ".hero-stagger",
        { y: 18 },
        {
          y: 0,
          stagger: 0.08,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
      gsap.fromTo(
        ".stadium-beam",
        { xPercent: -100 },
        { xPercent: 210, duration: 5.6, repeat: -1, ease: "none" }
      );
      gsap.fromTo(
        ".stadium-spark",
        { y: 30, opacity: 0 },
        {
          y: -120,
          opacity: 0.8,
          duration: 2.8,
          stagger: { each: 0.22, repeat: -1, yoyo: true },
          ease: "sine.inOut",
        }
      );
      gsap.to(".hero-glow", {
        xPercent: 16,
        yPercent: 10,
        scale: 1.18,
        duration: 3.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, heroRef);

    return () => media.revert();
  }, [motion]);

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

  const leader = playedGroup > 0 || adjustments.length > 0 ? rows[0] : null;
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

  return (
    <div ref={heroRef}>
      <PublicHeader />
      <main className="shell page-main">
        {!hasSupabase && (
          <p className="demo-notice">
            Demo mode active · Connect Supabase for live tournament accounts and official scores.
          </p>
        )}

        {/* Broadcast Stadium Hero */}
        <section className="hero hero-broadcast">
          <div className="hero-art" aria-hidden="true" />
          <div className="hero-grid-overlay" aria-hidden="true" />
          <div className="hero-glow" aria-hidden="true" />
          <div className="hero-shade" aria-hidden="true" />
          <div className="stadium-fx" aria-hidden="true">
            <span className="stadium-beam" />
            {Array.from({ length: 10 }, (_, i) => (
              <i
                key={i}
                className="stadium-spark"
                style={{ left: `${48 + i * 4.5}%`, bottom: `${10 + (i % 4) * 8}%` }}
              />
            ))}
          </div>

          <button
            className="motion-button"
            type="button"
            onClick={() => setMotion((prev) => !prev)}
            aria-label={motion ? "Pause stadium animation" : "Play stadium animation"}
          >
            {motion ? <Pause size={18} /> : <Play size={18} />}
          </button>

          <div className="hero-copy">
            <div className="eyebrow hero-stagger">
              <span /> SEASON 01 <b>/</b> 04–14 DEC 2026 · PKT
            </div>
            <h1>
              <span className="headline-line">
                <span>DREAM LEAGUE</span>
              </span>
              <span className="headline-line">
                <span>
                  <em className="headline-glint">SOCCOR</em>
                </span>
              </span>
            </h1>
            <p className="hero-stagger">
              Six clubs. Fifteen group clashes. Three knockout nights under the floodlights for the Season 1 crown.
            </p>
            <div className="hero-actions hero-stagger">
              <Link href="/fixtures/" className="button primary">
                <CalendarDays size={18} /> View Fixtures
              </Link>
              <Link href="/standings/" className="button secondary">
                <Trophy size={18} /> Points Table
              </Link>
            </div>
          </div>

          <div className="arena-orbit" aria-hidden="true" />
          <div className="hero-hud hero-stagger" aria-hidden="true">
            <div className="hero-hud-row">
              <span>SEASON WINDOW</span>
              <strong>04–14 DEC</strong>
            </div>
            <div className="hero-hud-row">
              <span>KICKOFFS</span>
              <strong>9:20 / 10:20 PM PKT</strong>
            </div>
            <div className="hero-hud-row">
              <span>PROGRESS</span>
              <strong>{totalPlayed} / 18 PLAYED</strong>
            </div>
          </div>
        </section>

        {/* Telemetry Metrics Bar */}
        <section className="metrics metrics-hud" aria-label="Tournament highlights">
          <div className="metric-tile">
            <span className="metric-icon">
              <CalendarDays size={20} />
            </span>
            <div>
              <strong>04–14 DEC</strong>
              <span>Season 1 dates (PKT)</span>
            </div>
          </div>
          <div className="metric-tile">
            <span className="metric-icon">
              <Users size={20} />
            </span>
            <div>
              <strong>06 CLUBS</strong>
              <span>18 total matches</span>
            </div>
          </div>
          <div className="metric-tile metric-tile-gold">
            <span className="metric-icon gold">
              <Trophy size={20} />
            </span>
            <div>
              <strong>RS 600</strong>
              <span>Winner’s prize pool</span>
            </div>
          </div>
        </section>

        {/* Matchday Broadcast Ticket */}
        {champion ? (
          <section className="ticket-card champion-card" aria-label="Season Champion">
            <div className="ticket-head">
              <span className="spotlight-label">
                <Crown size={16} /> SEASON 01 CHAMPION
              </span>
              <span className="status-pill final">Official</span>
            </div>
            <div className="spotlight-teams">
              <Crest id={champion} size={48} />
              <div>
                <h2>{teams[champion]}</h2>
                <p className="muted-copy">
                  Crowned champions of Dream League Soccor Season 1
                </p>
              </div>
            </div>
            <div className="ticket-foot">
              <span className="muted-copy">18/18 matches completed</span>
              <Link href="/knockouts/" className="button primary">
                View Bracket <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        ) : upcoming ? (
          <section className="ticket-card" aria-label="Next fixture">
            <div className="ticket-head">
              <span className="spotlight-label">
                <Flame size={16} /> NEXT FIXTURE · M{String(upcoming.id).padStart(2, "0")}
              </span>
              <span className="status-pill scheduled">Scheduled</span>
            </div>

            <div className="ticket-matchup">
              <div className="ticket-club">
                <div className="crest-halo">
                  {upcoming.home ? <Crest id={upcoming.home} size={42} /> : <Crown size={24} />}
                </div>
                <strong>{upcomingHomeLabel}</strong>
              </div>

              <div className="ticket-center">
                <span className="vs-diamond">
                  <b>VS</b>
                </span>
                <time>
                  {upcoming.day} Dec · {upcoming.time} PKT
                </time>
              </div>

              <div className="ticket-club right">
                <div className="crest-halo">
                  {upcoming.away ? <Crest id={upcoming.away} size={42} /> : <Crown size={24} />}
                </div>
                <strong>{upcomingAwayLabel}</strong>
              </div>
            </div>

            <div className="ticket-foot">
              <span className="muted-copy">
                {upcoming.id <= 15 ? "Group Stage · Round Robin" : "Elimination Stage"}
              </span>
              <Link href="/fixtures/" className="inline-link">
                Full match schedule <ArrowRight size={15} />
              </Link>
            </div>
          </section>
        ) : null}

        {/* Bento Tournament Hub */}
        <section className="bento-hub" aria-label="Explore tournament">
          <div className="section-title">
            <div>
              <div className="kicker">
                <Sparkles size={15} /> TOURNAMENT HUB
              </div>
              <h2>Matchday Command</h2>
            </div>
          </div>

          <div className="bento-grid">
            <Link href="/fixtures/" className="bento-card bento-featured">
              <div className="bento-top">
                <span className="kicker">
                  <CalendarDays size={15} /> MATCH CENTRE
                </span>
                <span className="bento-tag">{playedGroup}/15 Group</span>
              </div>
              <h3>Fixtures &amp; Results</h3>
              <p>
                Browse every match grouped by PKT matchday, filter by club, and track official scores as soon as they drop.
              </p>
              <span className="card-cta">
                Open Fixtures <ArrowRight size={15} />
              </span>
            </Link>

            <Link href="/standings/" className="bento-card bento-featured">
              <div className="bento-top">
                <span className="kicker">
                  <Trophy size={15} /> GROUP STAGE
                </span>
                <span className="bento-tag">Top 4 Qualify</span>
              </div>
              <h3>Points Table</h3>
              {leader ? (
                <div className="bento-leader">
                  <Crest id={leader.id} size={28} />
                  <span>
                    <strong>{teams[leader.id]}</strong> leads with {leader.pts} pts
                  </span>
                </div>
              ) : (
                <p>
                  Live read-only league standings ranked by points, goal difference, and goals scored.
                </p>
              )}
              <span className="card-cta">
                Open Points Table <ArrowRight size={15} />
              </span>
            </Link>

            <Link href="/knockouts/" className="bento-card">
              <div className="bento-top">
                <span className="kicker">
                  <Swords size={15} /> ELIMINATION
                </span>
                <span className="bento-tag">12–14 Dec</span>
              </div>
              <h3>Knockout Bracket</h3>
              <p>1st vs 4th, 2nd vs 3rd, and the Grand Final under 9:20 PM PKT floodlights.</p>
              <span className="card-cta">
                Open Bracket <ArrowRight size={15} />
              </span>
            </Link>

            <Link href="/rules/" className="bento-card">
              <div className="bento-top">
                <span className="kicker">
                  <CircleHelp size={15} /> FORMAT
                </span>
                <span className="bento-tag">Season 1</span>
              </div>
              <h3>Tournament Rules</h3>
              <p>3-1-0 scoring, tie-breaker order, penalty shootouts, and club registration steps.</p>
              <span className="card-cta">
                Read Rules <ArrowRight size={15} />
              </span>
            </Link>
          </div>
        </section>

        {/* Six Competing Clubs */}
        <section className="clubs-strip" aria-label="Competing teams">
          <div className="section-title">
            <div>
              <div className="kicker">
                <Users size={15} /> SEASON 01 LINEUP
              </div>
              <h2>Six Competing Clubs</h2>
            </div>
            <Link href="/login/" className="inline-link">
              Team Login <ArrowRight size={15} />
            </Link>
          </div>
          <div className="clubs-grid">
            {teamIds.map((id, idx) => (
              <div key={id} className="club-card">
                <span className="club-num">0{idx + 1}</span>
                <Crest id={id} size={34} />
                <span className="club-name">{teams[id]}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
