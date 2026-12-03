"use client";

import Link from "next/link";
import { ArrowRight, CircleHelp } from "lucide-react";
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
  return (
    <div>
      <PublicHeader />
      <main className="shell page-main">
        <div className="page-head">
          <div>
            <div className="kicker">
              <CircleHelp size={15} /> TOURNAMENT FORMAT
            </div>
            <h1>Match Rules</h1>
            <p className="page-sub">
              Official competition format, scoring rules, and team registration guidelines for Season 1.
            </p>
          </div>
          <Link href="/login/" className="button primary">
            Team Login <ArrowRight size={16} />
          </Link>
        </div>

        <div className="rules-stack">
          {ruleItems.map((rule) => (
            <article key={rule.title} className="panel-card">
              <h2>{rule.title}</h2>
              <p className="rule-copy">{rule.body}</p>
            </article>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
