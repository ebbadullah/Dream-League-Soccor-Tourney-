"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Scale } from "lucide-react";
import { AdminShell } from "../../components/AdminShell";
import { Crest } from "../../components/Crest";
import { db } from "../../db";
import { useSession } from "../../session";
import { standings, teamIds, teams, type Team } from "../../league";

export default function AdminAdjustmentsPage() {
  const { hasSupabase, scores, adjustments, refreshData, saveDemoData } =
    useSession();
  const [selectedTeam, setSelectedTeam] = useState<Team>("croatia");
  const [deltaInput, setDeltaInput] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const rows = standings(scores, adjustments);
  const currentRow = rows.find((r) => r.id === selectedTeam)!;
  const parsedDelta = deltaInput === "" ? 0 : Number(deltaInput);
  const validDelta =
    Number.isInteger(parsedDelta) &&
    parsedDelta !== 0 &&
    parsedDelta >= -99 &&
    parsedDelta <= 99;
  const newTotal = currentRow.pts + (Number.isFinite(parsedDelta) ? parsedDelta : 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setNotice("");
    setErrorMsg("");

    const trimmedReason = reason.trim();
    if (!validDelta || !trimmedReason) {
      setErrorMsg("Enter a non-zero integer adjustment (-99 to 99) and a reason.");
      return;
    }

    setBusy(true);
    try {
      if (!hasSupabase || !db) {
        if (scores.some((s) => s.match_id >= 16)) {
          setErrorMsg("Clear knockout results before adjusting points.");
          return;
        }
        saveDemoData(scores, [
          ...adjustments,
          { team: selectedTeam, delta: parsedDelta, reason: trimmedReason },
        ]);
        setDeltaInput("");
        setReason("");
        setNotice("Demo points adjustment saved.");
        return;
      }

      const { error } = await db.rpc("add_point_adjustment", {
        p_team: selectedTeam,
        p_delta: parsedDelta,
        p_reason: trimmedReason,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await refreshData();
      setDeltaInput("");
      setReason("");
      setNotice("Points adjustment published.");
    } catch {
      setErrorMsg("Could not publish adjustment. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <Scale size={15} /> STANDINGS OVERRIDE
          </div>
          <h1>Points Adjustments</h1>
          <p className="page-sub">
            Apply disciplinary deductions or bonus points separately from matchday scoring.
          </p>
        </div>
      </div>

      <section className="panel-card">
        <form onSubmit={handleSubmit}>
          <label>
            Team
            <select
              value={selectedTeam}
              disabled={busy}
              onChange={(e) => setSelectedTeam(e.target.value as Team)}
            >
              {teamIds.map((id) => (
                <option key={id} value={id}>
                  {teams[id]}
                </option>
              ))}
            </select>
          </label>

          <div className="adjustment-preview">
            <div className="adj-preview-team">
              <Crest id={selectedTeam} size={32} />
              <strong>{teams[selectedTeam]}</strong>
            </div>
            <div className="adj-preview-math">
              <div>
                <span>Current Points</span>
                <strong>{currentRow.pts}</strong>
              </div>
              <div>
                <span>Adjustment</span>
                <strong
                  className={
                    parsedDelta > 0
                      ? "delta plus"
                      : parsedDelta < 0
                        ? "delta minus"
                        : undefined
                  }
                >
                  {parsedDelta > 0 ? `+${parsedDelta}` : parsedDelta}
                </strong>
              </div>
              <div>
                <span>New Total</span>
                <strong className="accent-text">{newTotal}</strong>
              </div>
            </div>
          </div>

          <label>
            Points to add or deduct
            <input
              type="number"
              min={-99}
              max={99}
              step={1}
              placeholder="e.g. -3 or 2"
              value={deltaInput}
              disabled={busy}
              onChange={(e) => setDeltaInput(e.target.value)}
              required
            />
          </label>

          <label>
            Reason (required)
            <input
              type="text"
              maxLength={160}
              placeholder="Explain why points are being adjusted"
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </label>

          {notice && (
            <p className="alert-banner success" role="status">
              <CheckCircle2 size={16} /> {notice}
            </p>
          )}
          {errorMsg && (
            <p className="alert-banner error" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="form-actions">
            <button
              type="submit"
              className="button primary"
              disabled={busy || !validDelta || !reason.trim()}
            >
              {busy ? "Publishing…" : "Publish Adjustment"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel-card">
        <h2>Adjustment History</h2>
        {adjustments.length === 0 ? (
          <p className="muted-copy">No point adjustments have been published yet.</p>
        ) : (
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
        )}
      </section>
    </AdminShell>
  );
}
