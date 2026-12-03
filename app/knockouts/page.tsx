"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Crown, Shield, Swords } from "lucide-react";
import gsap from "gsap";
import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { Crest } from "../components/Crest";
import { useSession } from "../session";
import { bracket, teams } from "../league";

export default function KnockoutsPage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const { scores, adjustments, dataLoading, dataError } = useSession();
  const knockout = bracket(scores, adjustments);
  const played = scores.filter((s) => s.match_id <= 15).length;

  useEffect(() => {
    if (!pageRef.current) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".sub-hero-stagger, .bracket-card", {
        y: 18,
        opacity: 0.01,
        duration: 0.55,
        stagger: 0.08,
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
                <Swords size={15} /> ELIMINATION STAGE · PKT
              </div>
              <h1 className="sub-hero-stagger">Knockout Bracket</h1>
              <p className="page-sub sub-hero-stagger">
                {played === 15
                  ? "Group stage complete. Top 4 seeds are locked."
                  : `Seeds lock after all 15 group matches are published (${played}/15 played).`}
              </p>
            </div>
            <Link href="/standings/" className="button secondary sub-hero-stagger">
              Points Table <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        {dataError && (
          <p className="alert-banner error" role="alert">
            {dataError}
          </p>
        )}

        {dataLoading ? (
          <div className="panel-card">Loading knockout bracket…</div>
        ) : (
          <div className="bracket">
            {knockout.map((f) => {
              const s = scores.find((r) => r.match_id === f.id);
              const isFinal = Boolean(s);
              return (
                <article
                  className={
                    f.id === 18
                      ? "bracket-card bracket-pro final"
                      : "bracket-card bracket-pro"
                  }
                  key={f.id}
                >
                  <div className="match-meta">
                    <span>
                      {f.id === 18 && <Crown size={14} className="inline-icon" />} {f.title}
                    </span>
                    <time>
                      {f.day} Dec · {f.time} PKT
                    </time>
                    <span className={isFinal ? "status-pill final" : "status-pill scheduled"}>
                      {isFinal ? "Final" : "Scheduled"}
                    </span>
                  </div>
                  <div className="bracket-side">
                    {f.home ? <Crest id={f.home} size={28} /> : <Shield size={22} />}
                    <span>{f.home ? teams[f.home] : f.homeLabel}</span>
                    <b>{s ? s.home_goals : "–"}</b>
                  </div>
                  <div className="bracket-side">
                    {f.away ? <Crest id={f.away} size={28} /> : <Shield size={22} />}
                    <span>{f.away ? teams[f.away] : f.awayLabel}</span>
                    <b>{s ? s.away_goals : "–"}</b>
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
      </main>
      <PublicFooter />
    </div>
  );
}
