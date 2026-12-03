"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, CircleHelp } from "lucide-react";
import gsap from "gsap";
import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";

const ruleItems = [
  {
    title: "Group Stage Scoring & Tie-Breakers",
    body: "Each team plays the other five clubs once (15 group matches total from 04–11 December 2026). Win = 3 points, Draw = 1 point, Loss = 0 points. Level teams are ranked by Goal Difference (GD), then Goals Scored (GF), then Team ID.",
  },
  {
    title: "Knockout Qualification & Shootouts",
    body: "Once all 15 group results are published, the top 4 teams advance: 1st plays 4th (Semi-final 1, 12 Dec) and 2nd plays 3rd (Semi-final 2, 13 Dec). Both winners meet in the Grand Final (14 Dec). A tied knockout match requires a penalty shootout winner.",
  },
  {
    title: "Match Timings (PKT)",
    body: "All fixtures are scheduled in Pakistan Standard Time (PKT) at 9:20 PM or 10:20 PM PKT. Official scores are published by tournament organizers and immediately update the public standings.",
  },
  {
    title: "Team Accounts & Approval",
    body: "Team managers create an account via Team Login, choose one of the six fixed team slots, and submit a request. Organizers review and approve one account per team.",
  },
];

export default function RulesPage() {
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pageRef.current) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".sub-hero-stagger, .rule-pro", {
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
                <CircleHelp size={15} /> TOURNAMENT FORMAT
              </div>
              <h1 className="sub-hero-stagger">Match Rules</h1>
              <p className="page-sub sub-hero-stagger">
                Official competition format, scoring rules, and team registration guidelines for Season 1.
              </p>
            </div>
            <Link href="/login/" className="button primary sub-hero-stagger">
              Team Login <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        <div className="rules-stack">
          {ruleItems.map((rule, idx) => (
            <article key={rule.title} className="panel-card rule-pro">
              <div className="rule-num">0{idx + 1}</div>
              <div>
                <h2>{rule.title}</h2>
                <p className="rule-copy">{rule.body}</p>
              </div>
            </article>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
