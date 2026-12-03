"use client";

import { useState } from "react";
import { Check, UserCheck, X } from "lucide-react";
import { AdminShell } from "../../components/AdminShell";
import { Crest } from "../../components/Crest";
import { db } from "../../db";
import { useSession } from "../../session";
import { teams, type TeamRequest } from "../../league";

type TabStatus = "pending" | "approved" | "rejected";

export default function AdminRequestsPage() {
  const { hasSupabase, requests, refreshAccount } = useSession();
  const [tab, setTab] = useState<TabStatus>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const counts = {
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  };

  const visible = requests.filter((r) => r.status === tab);

  async function decide(req: TeamRequest, nextStatus: "approved" | "rejected") {
    if (!db || busyId) return;
    setBusyId(req.user_id);
    setNotice("");
    setErrorMsg("");
    try {
      const { error } = await db
        .from("team_requests")
        .update({ status: nextStatus })
        .eq("user_id", req.user_id);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await refreshAccount();
      setNotice(
        `${teams[req.team]} request ${nextStatus === "approved" ? "approved" : "rejected"}.`
      );
    } catch {
      setErrorMsg("Could not update request status. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <UserCheck size={15} /> CLUB ACCESS CONTROL
          </div>
          <h1>Team Requests</h1>
          <p className="page-sub">
            Review team account claims. Only one approved account is allowed per club.
          </p>
        </div>
      </div>

      {!hasSupabase ? (
        <div className="panel-card">
          <p className="muted-copy">
            Team request approvals require a live Supabase connection.
          </p>
        </div>
      ) : (
        <>
          <div className="tabs tabs-3" role="tablist" aria-label="Request status">
            {(["pending", "approved", "rejected"] as const).map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={tab === status}
                aria-pressed={tab === status}
                onClick={() => {
                  setTab(status);
                  setNotice("");
                  setErrorMsg("");
                }}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)} ({counts[status]})
              </button>
            ))}
          </div>

          {notice && (
            <p className="alert-banner success" role="status">
              {notice}
            </p>
          )}
          {errorMsg && (
            <p className="alert-banner error" role="alert">
              {errorMsg}
            </p>
          )}

          {visible.length === 0 ? (
            <div className="panel-card">
              <p className="muted-copy">No {tab} team requests.</p>
            </div>
          ) : (
            <div className="requests-stack">
              {visible.map((req) => {
                const isBusy = busyId === req.user_id;
                return (
                  <article className="panel-card request-card" key={req.user_id}>
                    <div className="request-card-head">
                      <div className="request-team">
                        <Crest id={req.team} size={36} />
                        <div>
                          <strong>{teams[req.team]}</strong>
                          <small className="muted-copy mono-id">{req.user_id}</small>
                        </div>
                      </div>
                      <span
                        className={
                          req.status === "approved"
                            ? "status-pill final"
                            : req.status === "rejected"
                              ? "status-pill rejected"
                              : "status-pill scheduled"
                        }
                      >
                        {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                      </span>
                    </div>

                    <div className="request-actions">
                      {req.status !== "approved" && (
                        <button
                          type="button"
                          className="button primary"
                          disabled={Boolean(busyId)}
                          onClick={() => void decide(req, "approved")}
                        >
                          <Check size={16} />
                          {isBusy ? "Saving…" : "Approve"}
                        </button>
                      )}
                      {req.status !== "rejected" && (
                        <button
                          type="button"
                          className="button secondary"
                          disabled={Boolean(busyId)}
                          onClick={() => void decide(req, "rejected")}
                        >
                          <X size={16} />
                          {isBusy ? "Saving…" : "Reject"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
