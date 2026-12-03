"use client";

import { useState } from "react";
import { Award, CheckCircle2, Clipboard } from "lucide-react";
import { AdminShell } from "../../components/AdminShell";
import { Crest } from "../../components/Crest";
import { useSession } from "../../session";
import { buildStandingsPrompt, standings, teams } from "../../league";

export default function AdminExportPage() {
  const { scores, adjustments } = useSession();
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const rows = standings(scores, adjustments);
  const played = scores.filter((s) => s.match_id <= 15).length;
  const hasRank = played > 0 || adjustments.length > 0;
  const prompt = buildStandingsPrompt(scores, adjustments);

  async function copyPrompt() {
    setCopied(false);
    setErrorMsg("");
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      setErrorMsg("Clipboard access failed. Copy the prompt text manually below.");
    }
  }

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <Award size={15} /> PUBLISHED TABLE EXPORT
          </div>
          <h1>Standings Export</h1>
          <p className="page-sub">
            Preview the current published table and copy the image prompt for social graphics.
          </p>
        </div>
      </div>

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

      <section className="panel-card">
        <h2>Image Prompt</h2>
        <p className="muted-copy">
          Includes the exact current published table values in order.
        </p>
        <textarea
          className="prompt-box"
          aria-label="Standings image prompt"
          readOnly
          value={prompt}
          rows={11}
        />
        {copied && (
          <p className="alert-banner success" role="status">
            <CheckCircle2 size={16} /> Image prompt copied to clipboard.
          </p>
        )}
        {errorMsg && (
          <p className="alert-banner error" role="alert">
            {errorMsg}
          </p>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="button primary"
            onClick={() => void copyPrompt()}
          >
            <Clipboard size={16} /> Copy Image Prompt
          </button>
        </div>
      </section>
    </AdminShell>
  );
}
