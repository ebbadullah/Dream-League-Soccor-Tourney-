"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import gsap from "gsap";
import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { Crest } from "../components/Crest";
import { useSession } from "../session";
import { standings, teams } from "../league";

export default function StandingsPage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const { scores, adjustments, dataLoading, dataError, hasSupabase } = useSession();

  const rows = standings(scores, adjustments);
  const played = scores.filter((s) => s.match_id <= 15).length;
  const hasRanking = played > 0 || adjustments.length > 0;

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

  return (
    <div ref={pageRef}>
      <PublicHeader />
      <main className="shell page-main">
        <section className="sub-hero-banner">
          <div className="page-head">
            <div>
              <div className="kicker sub-hero-stagger">
                <Trophy size={15} /> GROUP STAGE · READ-ONLY
              </div>
              <h1 className="sub-hero-stagger">Points Table</h1>
              <p className="page-sub sub-hero-stagger">
                {played}/15 group matches played · Top 4 teams qualify for the semi-finals.
              </p>
            </div>
            <Link href="/knockouts/" className="button secondary sub-hero-stagger">
              Knockout Bracket <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        {!hasSupabase && (
          <p className="demo-notice">Demo standings · sample results</p>
        )}
        {dataError && (
          <p className="alert-banner error" role="alert">
            {dataError}
          </p>
        )}

        <div className="table-card table-pro">
          {dataLoading ? (
            <div className="panel-pad">Loading standings…</div>
          ) : (
            <>
              <div className="table-overflow">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Team</th>
                      <th title="Played">P</th>
                      <th title="Won">W</th>
                      <th title="Drawn">D</th>
                      <th title="Lost">L</th>
                      <th title="Goal difference">GD</th>
                      <th>Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr
                        key={r.id}
                        className={hasRanking && i < 4 ? "qualifying" : ""}
                      >
                        <td>{hasRanking ? i + 1 : "–"}</td>
                        <th scope="row">
                          <Crest id={r.id} size={28} />
                          <span>{teams[r.id]}</span>
                        </th>
                        <td>{r.p}</td>
                        <td>{r.w}</td>
                        <td>{r.d}</td>
                        <td>{r.l}</td>
                        <td>
                          {r.gd > 0 ? "+" : ""}
                          {r.gd}
                        </td>
                        <td>{r.pts}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="table-note">
                <span /> {played}/15 played · Top 4 qualify · Ranked by Pts, GD, GF
              </div>
            </>
          )}
        </div>

        {adjustments.length > 0 && (
          <section className="adjustments-public" aria-label="Published point adjustments">
            <h2>Published Point Adjustments</h2>
            <div className="panel-card">
              <ul className="adj-list">
                {adjustments.map((adj, idx) => (
                  <li key={adj.id ?? idx} className="adj-item">
                    <div className="adj-team">
                      <Crest id={adj.team} size={24} />
                      <strong>{teams[adj.team]}</strong>
                      <span className={adj.delta > 0 ? "delta plus" : "delta minus"}>
                        {adj.delta > 0 ? `+${adj.delta}` : adj.delta} pts
                      </span>
                    </div>
                    <p className="muted-copy">{adj.reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
