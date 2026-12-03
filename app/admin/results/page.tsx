"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CalendarCheck, CheckCircle2, Trash2 } from "lucide-react";
import { AdminShell } from "../../components/AdminShell";
import { Crest } from "../../components/Crest";
import { db } from "../../db";
import { useSession } from "../../session";
import {
  bracket,
  fixtures,
  formatMatchday,
  matchdays,
  teams,
  type Score,
  type Team,
} from "../../league";

type DraftMap = Record<
  number,
  { home: string; away: string; shootout: Team | "" }
>;

function buildDrafts(
  dayMatches: Array<{ id: number }>,
  scores: Score[]
): DraftMap {
  const map: DraftMap = {};
  for (const m of dayMatches) {
    const saved = scores.find((s) => s.match_id === m.id);
    map[m.id] = {
      home: saved ? String(saved.home_goals) : "",
      away: saved ? String(saved.away_goals) : "",
      shootout: saved?.shootout_winner ?? "",
    };
  }
  return map;
}

export default function AdminResultsPage() {
  const { hasSupabase, scores, adjustments, refreshData, saveDemoData } =
    useSession();
  const [day, setDay] = useState<number>(4);
  const [drafts, setDrafts] = useState<DraftMap>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramDay = Number(params.get("day"));
    if (paramDay >= 4 && paramDay <= 14) setDay(paramDay);
  }, []);

  const dayMatches = [...fixtures, ...bracket(scores, adjustments)].filter(
    (f) => f.day === day
  );

  useEffect(() => {
    setDrafts(buildDrafts(dayMatches, scores));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, scores]);

  function updateDraft(
    matchId: number,
    patch: Partial<{ home: string; away: string; shootout: Team | "" }>
  ) {
    setDrafts((prev) => ({
      ...prev,
      [matchId]: { ...prev[matchId], ...patch },
    }));
  }

  function hasDependentScores(id: number) {
    return scores.some((s) =>
      id <= 15 ? s.match_id >= 16 : id <= 17 && s.match_id === 18
    );
  }

  function isMatchDirty(matchId: number) {
    const draft = drafts[matchId];
    if (!draft) return false;
    const saved = scores.find((s) => s.match_id === matchId);
    if (!saved) {
      return draft.home !== "" || draft.away !== "";
    }
    return (
      draft.home !== String(saved.home_goals) ||
      draft.away !== String(saved.away_goals) ||
      draft.shootout !== (saved.shootout_winner ?? "")
    );
  }

  const anyDirty = dayMatches.some((m) => isMatchDirty(m.id));

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setNotice("");
    setErrorMsg("");

    const entries: Array<{
      match_id: number;
      home_goals: number;
      away_goals: number;
      shootout_winner: Team | null;
    }> = [];

    for (const f of dayMatches) {
      const d = drafts[f.id] ?? { home: "", away: "", shootout: "" };
      if (d.home === "" && d.away === "") continue;
      if (d.home === "" || d.away === "") {
        setErrorMsg("Enter both home and away scores for each match you want to publish.");
        return;
      }
      const homeGoals = Number(d.home);
      const awayGoals = Number(d.away);
      const tiedKnockout = f.id >= 16 && homeGoals === awayGoals;
      if (
        tiedKnockout &&
        d.shootout !== f.home &&
        d.shootout !== f.away
      ) {
        setErrorMsg("Select the penalty winner for the tied knockout match.");
        return;
      }
      entries.push({
        match_id: f.id,
        home_goals: homeGoals,
        away_goals: awayGoals,
        shootout_winner: tiedKnockout ? (d.shootout as Team) : null,
      });
    }

    if (entries.length === 0) {
      setErrorMsg("Enter scores for at least one match before publishing.");
      return;
    }

    setBusy(true);
    try {
      if (!hasSupabase || !db) {
        if (entries.some((e) => hasDependentScores(e.match_id))) {
          setErrorMsg("Clear dependent knockout results first.");
          return;
        }
        const nextScores = [
          ...scores.filter((s) => !entries.some((e) => e.match_id === s.match_id)),
          ...entries,
        ];
        saveDemoData(nextScores, adjustments);
        setNotice("Demo matchday scores saved in this tab.");
        return;
      }

      const { error } = await db.rpc("publish_day_scores", {
        p_scores: entries,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await refreshData();
      setNotice("Official matchday results published to Supabase.");
    } catch {
      setErrorMsg("Failed to publish scores. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClear(matchId: number) {
    if (busy) return;
    if (!window.confirm("Clear this official result?")) return;
    setBusy(true);
    setNotice("");
    setErrorMsg("");
    try {
      if (!hasSupabase || !db) {
        if (hasDependentScores(matchId)) {
          setErrorMsg("Clear dependent knockout results first.");
          return;
        }
        saveDemoData(
          scores.filter((s) => s.match_id !== matchId),
          adjustments
        );
        setNotice("Demo result cleared.");
        return;
      }
      const { error } = await db.rpc("clear_score", { p_match: matchId });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await refreshData();
      setNotice("Official result cleared.");
    } catch {
      setErrorMsg("Could not clear result. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <CalendarCheck size={15} /> OFFICIAL SCORING · PKT
          </div>
          <h1>Matchday Results</h1>
          <p className="page-sub">
            Select a matchday in PKT, enter scores, and publish them together.
          </p>
        </div>
      </div>

      <div className="panel-card">
        <label>
          Matchday (PKT)
          <select
            value={day}
            disabled={busy}
            onChange={(e) => {
              setDay(Number(e.target.value));
              setNotice("");
              setErrorMsg("");
            }}
          >
            {matchdays.map((d) => (
              <option key={d} value={d}>
                {formatMatchday(d, true)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {anyDirty && (
        <p className="alert-banner warning" role="status">
          You have unpublished edits for {formatMatchday(day)}. Publish to make them official.
        </p>
      )}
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

      <form onSubmit={handlePublish} className="results-editor-form">
        {dayMatches.map((f) => {
          const saved = scores.find((s) => s.match_id === f.id);
          const draft = drafts[f.id] ?? { home: "", away: "", shootout: "" };
          const dirty = isMatchDirty(f.id);
          const lockedTeams = !f.home || !f.away;
          const isTiedKnockout =
            f.id >= 16 &&
            draft.home !== "" &&
            draft.away !== "" &&
            Number(draft.home) === Number(draft.away);

          const statusLabel = dirty
            ? "Unpublished edit"
            : saved
              ? "Official result"
              : "Awaiting score";
          const statusClass = dirty
            ? "status-pill unsent"
            : saved
              ? "status-pill final"
              : "status-pill scheduled";

          return (
            <fieldset
              className="panel-card editor-match-card"
              key={f.id}
              disabled={busy || lockedTeams}
            >
              <div className="editor-match-head">
                <span className="kicker">
                  {"title" in f ? f.title : `Match ${f.id}`} · {f.time} PKT
                </span>
                <span className={statusClass}>{statusLabel}</span>
              </div>

              {lockedTeams ? (
                <p className="muted-copy">
                  Teams are seeded once all prior stage matches are published.
                </p>
              ) : (
                <>
                  <div className="editor-score-grid">
                    <label className="editor-team-field">
                      <span className="editor-team-label">
                        {f.home && <Crest id={f.home} size={26} />}
                        {f.home ? teams[f.home] : "Home TBD"}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={draft.home}
                        onChange={(e) =>
                          updateDraft(f.id, { home: e.target.value })
                        }
                      />
                    </label>

                    <label className="editor-team-field">
                      <span className="editor-team-label">
                        {f.away && <Crest id={f.away} size={26} />}
                        {f.away ? teams[f.away] : "Away TBD"}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={draft.away}
                        onChange={(e) =>
                          updateDraft(f.id, { away: e.target.value })
                        }
                      />
                    </label>
                  </div>

                  {isTiedKnockout && f.home && f.away && (
                    <label className="penalty-field">
                      Penalty shootout winner (required for tied knockout)
                      <select
                        value={draft.shootout}
                        onChange={(e) =>
                          updateDraft(f.id, {
                            shootout: e.target.value as Team | "",
                          })
                        }
                      >
                        <option value="">Select penalty winner</option>
                        <option value={f.home}>{teams[f.home]}</option>
                        <option value={f.away}>{teams[f.away]}</option>
                      </select>
                    </label>
                  )}

                  {saved && (
                    <div className="editor-card-actions">
                      <button
                        type="button"
                        className="button secondary compact-btn"
                        onClick={() => void handleClear(f.id)}
                      >
                        <Trash2 size={15} /> Clear official result
                      </button>
                    </div>
                  )}
                </>
              )}
            </fieldset>
          );
        })}

        <div className="form-actions">
          <button
            type="submit"
            className="button primary"
            disabled={busy || dayMatches.every((f) => !f.home || !f.away)}
          >
            {busy ? "Publishing…" : "Publish Entered Scores"}
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
