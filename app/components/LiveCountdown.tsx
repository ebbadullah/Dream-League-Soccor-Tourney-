"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ended: boolean;
};

function calcTimeLeft(targetMs: number): TimeLeft {
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, ended: false };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function LiveCountdown({
  targetAt,
  label,
}: {
  targetAt: number;
  label: string;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calcTimeLeft(targetAt));

  useEffect(() => {
    setTimeLeft(calcTimeLeft(targetAt));
    const id = window.setInterval(() => {
      setTimeLeft(calcTimeLeft(targetAt));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetAt]);

  return (
    <div className="countdown-embedded" aria-label={label}>
      <div className="countdown-sublabel">
        <Timer size={14} /> <span>{label}</span>
      </div>

      {timeLeft.ended ? (
        <div className="countdown-live">
          <span className="status-pill final">KICKOFF LIVE · MATCHDAY IN PROGRESS</span>
        </div>
      ) : (
        <div className="countdown-grid" role="timer" aria-live="off">
          <div className="countdown-box">
            <strong>{pad(timeLeft.days)}</strong>
            <span>DAYS</span>
          </div>
          <div className="countdown-box">
            <strong>{pad(timeLeft.hours)}</strong>
            <span>HRS</span>
          </div>
          <div className="countdown-box">
            <strong>{pad(timeLeft.minutes)}</strong>
            <span>MIN</span>
          </div>
          <div className="countdown-box countdown-sec">
            <strong>{pad(timeLeft.seconds)}</strong>
            <span>SEC</span>
          </div>
        </div>
      )}
    </div>
  );
}
