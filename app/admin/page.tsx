"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  LayoutDashboard,
  UserCheck,
} from "lucide-react";
import { AdminShell } from "../components/AdminShell";
import { useSession } from "../session";
import { bracket, fixtures, formatMatchday, matchdays } from "../league";

export default function AdminOverviewPage() {
  const { requests, scores, adjustments, user } = useSession();
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const nextUnplayed = fixtures.find(
      (f) => !scores.some((s) => s.match_id === f.id)
    );
    return nextUnplayed?.day ?? 4;
  });

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const approvedCount = requests.filter((r) => r.status === "approved").length;

  const allMatches = [...fixtures, ...bracket(scores, adjustments)];
  const dayMatches = allMatches.filter((m) => m.day === selectedDay);
  const remainingForDay = dayMatches.filter(
    (m) => !scores.some((s) => s.match_id === m.id)
  ).length;
  const totalPlayed = scores.length;

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <LayoutDashboard size={15} /> ORGANIZER WORKSPACE
          </div>
          <h1>Overview</h1>
          <p className="page-sub">
            {user ? `Signed in as ${user.email}` : "Demo organizer session"} ·{" "}
            {totalPlayed}/18 matches published
          </p>
        </div>
      </div>

      <section className="admin-overview-stack">
        <div className="panel-card">
          <div className="section-row">
            <div>
              <div className="kicker">
                <UserCheck size={15} /> TEAM APPROVALS
              </div>
              <h2>{pendingCount} Pending {pendingCount === 1 ? "Request" : "Requests"}</h2>
              <p className="muted-copy">
                {approvedCount} of 6 club slots currently approved.
              </p>
            </div>
            <Link href="/admin/requests/" className="button primary">
              Review Requests <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div className="panel-card">
          <div className="section-row">
            <div>
              <div className="kicker">
                <CalendarCheck size={15} /> MATCHDAY STATUS
              </div>
              <h2>
                {remainingForDay} {remainingForDay === 1 ? "Fixture" : "Fixtures"} Remaining
              </h2>
              <p className="muted-copy">
                For {formatMatchday(selectedDay, true)} (PKT) · {dayMatches.length} total scheduled.
              </p>
            </div>
            <Link
              href={`/admin/results/?day=${selectedDay}`}
              className="button primary"
            >
              Publish Results <ArrowRight size={16} />
            </Link>
          </div>

          <div className="day-select-inline">
            <label>
              Select Matchday (PKT)
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(Number(e.target.value))}
              >
                {matchdays.map((d) => (
                  <option key={d} value={d}>
                    {formatMatchday(d, true)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>
    </AdminShell>
  );
}
