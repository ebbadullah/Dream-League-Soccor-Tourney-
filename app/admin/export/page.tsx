"use client";

import { Award, Sparkles } from "lucide-react";
import { AdminShell } from "../../components/AdminShell";
import { Crest } from "../../components/Crest";
import { PosterStudio } from "../../components/PosterStudio";
import { useSession } from "../../session";
import { standings, teams } from "../../league";

export default function AdminExportPage() {
  const { scores, adjustments } = useSession();
  const rows = standings(scores, adjustments);
  const played = scores.filter((s) => s.match_id <= 15).length;
  const hasRank = played > 0 || adjustments.length > 0;

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <Award size={15} /> PUBLISHED TABLE &amp; POSTER STUDIO
          </div>
          <h1>Standings &amp; Poster Export</h1>
          <p className="page-sub">
            Generate crisp 1080p HD posters with real club crests, exact standings, and PKT match timings.
          </p>
        </div>
      </div>

      <section className="panel-card">
        <div className="kicker">
          <Sparkles size={15} /> HD BROADCAST POSTER STUDIO
        </div>
        <h2>Matchday &amp; Standings Poster Generator</h2>
        <p className="muted-copy">
          Renders real club crests and exact tournament numbers directly in HD—with optional AI stadium backdrops.
        </p>
        <PosterStudio scores={scores} adjustments={adjustments} />
      </section>

      <section className="panel-card">
        <h2>Published Standings Preview</h2>
        <div className="table-card mt-table">
          <div className="table-overflow">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Team</th>
                  <th>P</th>
                  <th>W</th>
                  <th>D</th>
                  <th>L</th>
                  <th>GD</th>
                  <th>Pts</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={r.id}
                    className={hasRank && i < 4 ? "qualifying" : ""}
                  >
                    <td>{hasRank ? i + 1 : "–"}</td>
                    <th scope="row">
                      <Crest id={r.id} size={26} />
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
            <span /> {played}/15 played · Top 4 qualify
          </div>
        </div>
      </section>
    </AdminShell>
  );
}
