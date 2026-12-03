"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  CalendarDays,
  Download,
  Loader2,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  bracket,
  fixtures,
  standings,
  teams,
  type Adjustment,
  type Score,
  type Team,
} from "../league";

type PosterMode = "fixture" | "result" | "standings";
type AspectKey = "9:16" | "1:1" | "16:9";

const DIMS: Record<AspectKey, { w: number; h: number; label: string }> = {
  "9:16": { w: 1080, h: 1350, label: "Portrait 4:5 (1080×1350)" },
  "1:1": { w: 1080, h: 1080, label: "Square 1:1 (1080×1080)" },
  "16:9": { w: 1280, h: 720, label: "Landscape 16:9 (1280×720)" },
};

const BG_STYLES = [
  { id: "stadium", label: "Official Stadium Floodlights" },
  { id: "neon", label: "Neon Lime Arena Beams" },
  { id: "cyber", label: "Tactical Cyber Pitch Grid" },
  { id: "gold", label: "Championship Gold Night" },
] as const;

type BgStyleId = (typeof BG_STYLES)[number]["id"];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function drawChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawBackdropEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgStyle: BgStyleId
) {
  const accent = bgStyle === "gold" ? "255, 211, 106" : "209, 251, 83";

  const leftCone = ctx.createRadialGradient(
    w * 0.18,
    h * 0.04,
    10,
    w * 0.22,
    h * 0.16,
    w * 0.78
  );
  leftCone.addColorStop(0, `rgba(${accent}, 0.25)`);
  leftCone.addColorStop(1, `rgba(${accent}, 0)`);
  ctx.fillStyle = leftCone;
  ctx.fillRect(0, 0, w, h);

  const rightCone = ctx.createRadialGradient(
    w * 0.82,
    h * 0.08,
    10,
    w * 0.78,
    h * 0.2,
    w * 0.7
  );
  rightCone.addColorStop(0, "rgba(255, 255, 255, 0.12)");
  rightCone.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = rightCone;
  ctx.fillRect(0, 0, w, h);

  if (bgStyle === "neon" || bgStyle === "gold") {
    ctx.save();
    ctx.strokeStyle = `rgba(${accent}, 0.12)`;
    ctx.lineWidth = 2;
    for (let i = -2; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w * (i * 0.25), 0);
      ctx.lineTo(w * (i * 0.25 + 0.35), h);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (bgStyle === "cyber") {
    ctx.save();
    ctx.strokeStyle = "rgba(209, 251, 83, 0.075)";
    ctx.lineWidth = 1;
    const step = 44;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function PosterStudio({
  scores,
  adjustments,
}: {
  scores: Score[];
  adjustments: Adjustment[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const allMatches = [...fixtures, ...bracket(scores, adjustments)];
  const nextUpcoming =
    allMatches.find((m) => !scores.some((s) => s.match_id === m.id)) ??
    allMatches[0];
  const lastPlayed =
    [...allMatches].reverse().find((m) =>
      scores.some((s) => s.match_id === m.id)
    ) ?? allMatches[0];

  const [mode, setMode] = useState<PosterMode>("fixture");
  const [aspect, setAspect] = useState<AspectKey>("1:1");
  const [selectedMatchId, setSelectedMatchId] = useState<number>(nextUpcoming.id);
  const [customHomeGoals, setCustomHomeGoals] = useState<string>("");
  const [customAwayGoals, setCustomAwayGoals] = useState<string>("");
  const [bgStyle, setBgStyle] = useState<BgStyleId>("stadium");
  const [rendering, setRendering] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  // Sync score inputs when match changes in result mode
  useEffect(() => {
    const saved = scores.find((s) => s.match_id === selectedMatchId);
    if (saved) {
      setCustomHomeGoals(String(saved.home_goals));
      setCustomAwayGoals(String(saved.away_goals));
    } else {
      setCustomHomeGoals("2");
      setCustomAwayGoals("1");
    }
  }, [selectedMatchId, scores]);

  const renderPoster = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setRendering(true);

    const { w, h } = DIMS[aspect];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setRendering(false);
      return;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.fillStyle = "#090a0f";
    ctx.fillRect(0, 0, w, h);

    try {
      const bgImg = await loadImage("/arena.webp");
      const scale = Math.max(w / bgImg.width, h / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.globalAlpha = bgStyle === "stadium" ? 0.45 : 0.26;
      ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    } catch {
      // Fallback solid dark stadium
    }

    const vig = ctx.createLinearGradient(0, 0, 0, h);
    vig.addColorStop(0, "rgba(9,10,15,0.9)");
    vig.addColorStop(0.5, "rgba(9,10,15,0.52)");
    vig.addColorStop(1, "rgba(9,10,15,0.96)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    drawBackdropEffects(ctx, w, h, bgStyle);

    const accentHex = bgStyle === "gold" ? "#ffd36a" : "#d1fb53";

    // Outer frame + sharp corner brackets
    ctx.strokeStyle =
      bgStyle === "gold"
        ? "rgba(255, 211, 106, 0.32)"
        : "rgba(209, 251, 83, 0.28)";
    ctx.lineWidth = 2;
    drawChamferRect(ctx, 26, 26, w - 52, h - 52, 22);
    ctx.stroke();
    drawCornerBrackets(ctx, 18, 18, w - 36, h - 36, 34, accentHex);

    // Top League Pill
    const pillW = Math.min(460, w * 0.56);
    const pillH = 38;
    ctx.fillStyle = "rgba(20, 26, 15, 0.92)";
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1.5;
    drawChamferRect(ctx, (w - pillW) / 2, 46, pillW, pillH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = `800 ${Math.round(w * 0.019)}px "Space Grotesk Variable", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("DREAM LEAGUE SOCCOR · SEASON 01", w / 2, 71);

    if (mode === "fixture" || mode === "result") {
      const match =
        allMatches.find((m) => m.id === selectedMatchId) ?? allMatches[0];
      const homeName = match.home
        ? teams[match.home]
        : "homeLabel" in match
          ? match.homeLabel
          : "TBD";
      const awayName = match.away
        ? teams[match.away]
          : "awayLabel" in match
            ? match.awayLabel
            : "TBD";
      const stageLabel =
        mode === "result"
          ? "FULL TIME · OFFICIAL RESULT"
          : "title" in match
            ? match.title.toUpperCase()
            : `MATCHDAY · M${String(match.id).padStart(2, "0")}`;

      ctx.fillStyle = "#f6f6fb";
      ctx.font = `italic 800 ${Math.round(w * 0.068)}px "Barlow Condensed", sans-serif`;
      ctx.fillText(stageLabel, w / 2, h * 0.175);

      const saved = scores.find((s) => s.match_id === match.id);
      const hg =
        customHomeGoals !== ""
          ? Number(customHomeGoals)
          : (saved?.home_goals ?? 0);
      const ag =
        customAwayGoals !== ""
          ? Number(customAwayGoals)
          : (saved?.away_goals ?? 0);

      const homeWon =
        mode === "result" &&
        (hg > ag || (hg === ag && saved?.shootout_winner === match.home));
      const awayWon =
        mode === "result" &&
        (ag > hg || (hg === ag && saved?.shootout_winner === match.away));

      const crestSize = Math.round(Math.min(w, h) * 0.22);
      const centerY = h * 0.45;
      const leftX = w * 0.23;
      const rightX = w * 0.77;

      const drawCrestBox = async (
        teamId: Team | null,
        cx: number,
        name: string,
        isWinner: boolean
      ) => {
        const box = crestSize + 40;
        if (isWinner) {
          const wg = ctx.createRadialGradient(
            cx,
            centerY,
            10,
            cx,
            centerY,
            box * 0.9
          );
          wg.addColorStop(0, "rgba(209, 251, 83, 0.28)");
          wg.addColorStop(1, "rgba(209, 251, 83, 0)");
          ctx.fillStyle = wg;
          ctx.fillRect(cx - box, centerY - box, box * 2, box * 2);
        }

        ctx.fillStyle = isWinner
          ? "rgba(26, 34, 18, 0.95)"
          : "rgba(17, 19, 27, 0.92)";
        ctx.strokeStyle = isWinner ? accentHex : "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = isWinner ? 3.5 : 2;
        drawChamferRect(ctx, cx - box / 2, centerY - box / 2, box, box, 18);
        ctx.fill();
        ctx.stroke();

        if (teamId) {
          try {
            const cImg = await loadImage(`/${teamId}.webp`);
            ctx.drawImage(
              cImg,
              cx - crestSize / 2,
              centerY - crestSize / 2,
              crestSize,
              crestSize
            );
          } catch {
            // ignore
          }
        }

        ctx.fillStyle = isWinner ? accentHex : "#f6f6fb";
        ctx.font = `800 ${Math.round(w * 0.042)}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(name.toUpperCase(), cx, centerY + box / 2 + 52);

        if (isWinner) {
          ctx.fillStyle = accentHex;
          ctx.font = `800 ${Math.round(w * 0.018)}px "Space Grotesk Variable", sans-serif`;
          ctx.fillText("WINNER", cx, centerY - box / 2 - 14);
        }
      };

      await Promise.all([
        drawCrestBox(match.home, leftX, homeName, homeWon),
        drawCrestBox(match.away, rightX, awayName, awayWon),
      ]);

      if (mode === "result") {
        // Big Broadcast Scoreboard Box
        const scoreW = Math.round(w * 0.24);
        const scoreH = Math.round(h * 0.13);
        ctx.fillStyle = "#121610";
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 3;
        drawChamferRect(
          ctx,
          w / 2 - scoreW / 2,
          centerY - scoreH / 2,
          scoreW,
          scoreH,
          14
        );
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accentHex;
        ctx.font = `italic 800 ${Math.round(w * 0.088)}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${hg} : ${ag}`, w / 2, centerY + 3);
        ctx.textBaseline = "alphabetic";
      } else {
        // VS Diamond
        ctx.save();
        ctx.translate(w / 2, centerY);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = accentHex;
        const dSize = Math.round(w * 0.08);
        ctx.fillRect(-dSize / 2, -dSize / 2, dSize, dSize);
        ctx.restore();

        ctx.fillStyle = "#0e1206";
        ctx.font = `800 ${Math.round(w * 0.042)}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("VS", w / 2, centerY + 2);
        ctx.textBaseline = "alphabetic";
      }

      // Bottom Info Bar
      const barW = w * 0.78;
      const barH = 74;
      const barX = (w - barW) / 2;
      const barY = h - 144;
      ctx.fillStyle = "rgba(21, 27, 16, 0.94)";
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2;
      drawChamferRect(ctx, barX, barY, barW, barH, 12);
      ctx.fill();
      ctx.stroke();

      let bottomText = `${match.day} DECEMBER 2026  ·  ${match.time} PKT`;
      if (mode === "result") {
        if (hg === ag && saved?.shootout_winner) {
          bottomText = `${teams[saved.shootout_winner].toUpperCase()} WON ON PENALTIES  ·  M${String(
            match.id
          ).padStart(2, "0")}`;
        } else if (hg === ag) {
          bottomText = `MATCH DRAWN  ·  ${match.day} DEC 2026`;
        } else {
          const winnerName = hg > ag ? homeName : awayName;
          bottomText = `${winnerName.toUpperCase()} VICTORY  ·  ${match.day} DEC 2026`;
        }
      }

      ctx.fillStyle = accentHex;
      ctx.font = `800 ${Math.round(w * 0.034)}px "Barlow Condensed", sans-serif`;
      ctx.fillText(bottomText, w / 2, barY + 47);
    } else {
      // Standings Poster
      const rows = standings(scores, adjustments);
      const played = scores.filter((s) => s.match_id <= 15).length;
      const hasRank = played > 0 || adjustments.length > 0;

      ctx.fillStyle = "#f6f6fb";
      ctx.font = `italic 800 ${Math.round(w * 0.08)}px "Barlow Condensed", sans-serif`;
      ctx.fillText("POINTS TABLE", w / 2, h * 0.145);

      const startY = h * 0.2;
      const tableW = w - 108;
      const startX = 54;
      const rowH = Math.min(115, Math.floor((h - startY - 120) / 7));

      ctx.fillStyle = "rgba(26, 28, 40, 0.95)";
      drawChamferRect(ctx, startX, startY, tableW, rowH * 0.75, 10);
      ctx.fill();

      ctx.fillStyle = "#a2a5b4";
      ctx.font = `700 ${Math.round(w * 0.022)}px "Space Grotesk Variable", sans-serif`;
      const cols = [
        { label: "#", x: startX + 34, align: "center" as const },
        { label: "CLUB", x: startX + 86, align: "left" as const },
        { label: "P", x: startX + tableW * 0.56, align: "center" as const },
        { label: "W", x: startX + tableW * 0.65, align: "center" as const },
        { label: "D", x: startX + tableW * 0.73, align: "center" as const },
        { label: "GD", x: startX + tableW * 0.83, align: "center" as const },
        { label: "PTS", x: startX + tableW * 0.94, align: "center" as const },
      ];
      for (const c of cols) {
        ctx.textAlign = c.align;
        ctx.fillText(c.label, c.x, startY + rowH * 0.48);
      }

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const y = startY + rowH * 0.85 + i * (rowH * 1.05);
        const isTop4 = hasRank && i < 4;

        ctx.fillStyle = isTop4 ? "rgba(27, 36, 18, 0.92)" : "rgba(17, 19, 27, 0.9)";
        ctx.strokeStyle = isTop4 ? accentHex : "rgba(38, 40, 54, 0.9)";
        ctx.lineWidth = 1.5;
        drawChamferRect(ctx, startX, y, tableW, rowH * 0.92, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isTop4 ? accentHex : "#a2a5b4";
        ctx.font = `800 ${Math.round(w * 0.032)}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(hasRank ? String(i + 1) : "–", cols[0].x, y + rowH * 0.58);

        try {
          const cImg = await loadImage(`/${r.id}.webp`);
          const cs = Math.round(rowH * 0.56);
          ctx.drawImage(cImg, startX + 66, y + (rowH * 0.92 - cs) / 2, cs, cs);
        } catch {
          // ignore
        }

        ctx.fillStyle = "#f6f6fb";
        ctx.font = `700 ${Math.round(w * 0.026)}px "Space Grotesk Variable", sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(teams[r.id], startX + 66 + rowH * 0.72, y + rowH * 0.56);

        ctx.textAlign = "center";
        ctx.fillStyle = "#d6d8e3";
        ctx.fillText(String(r.p), cols[2].x, y + rowH * 0.56);
        ctx.fillText(String(r.w), cols[3].x, y + rowH * 0.56);
        ctx.fillText(String(r.d), cols[4].x, y + rowH * 0.56);
        ctx.fillText(`${r.gd > 0 ? "+" : ""}${r.gd}`, cols[5].x, y + rowH * 0.56);

        ctx.fillStyle = accentHex;
        ctx.font = `800 ${Math.round(w * 0.034)}px "Barlow Condensed", sans-serif`;
        ctx.fillText(String(r.pts), cols[6].x, y + rowH * 0.58);
      }

      ctx.fillStyle = "#a2a5b4";
      ctx.font = `700 ${Math.round(w * 0.02)}px "Space Grotesk Variable", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(
        `${played}/15 GROUP MATCHES PLAYED  ·  TOP 4 QUALIFY FOR SEMI-FINALS`,
        w / 2,
        h - 54
      );
    }

    setPreviewUrl(canvas.toDataURL("image/png"));
    setRendering(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    aspect,
    bgStyle,
    mode,
    selectedMatchId,
    customHomeGoals,
    customAwayGoals,
    scores,
    adjustments,
  ]);

  useEffect(() => {
    void renderPoster();
  }, [renderPoster]);

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        mode === "standings"
          ? `dls-standings-${Date.now()}.png`
          : mode === "result"
            ? `dls-result-m${selectedMatchId}-${Date.now()}.png`
            : `dls-fixture-m${selectedMatchId}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  return (
    <div className="poster-studio-wrap">
      <div className="tabs tabs-3" role="tablist" aria-label="Poster type">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "fixture"}
          aria-pressed={mode === "fixture"}
          onClick={() => {
            setMode("fixture");
            setAspect("1:1");
          }}
        >
          <CalendarDays size={15} /> Fixture
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "result"}
          aria-pressed={mode === "result"}
          onClick={() => {
            setMode("result");
            setSelectedMatchId(lastPlayed.id);
            setAspect("1:1");
          }}
        >
          <Award size={15} /> Score Card
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "standings"}
          aria-pressed={mode === "standings"}
          onClick={() => {
            setMode("standings");
            setAspect("9:16");
          }}
        >
          <Trophy size={15} /> Standings
        </button>
      </div>

      <div className="ai-options-row">
        {(mode === "fixture" || mode === "result") && (
          <label>
            Select Match (Auto Date &amp; PKT Time)
            <select
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(Number(e.target.value))}
            >
              {allMatches.map((m) => {
                const h = m.home
                  ? teams[m.home]
                  : "homeLabel" in m
                    ? m.homeLabel
                    : "TBD";
                const a = m.away
                  ? teams[m.away]
                  : "awayLabel" in m
                    ? m.awayLabel
                    : "TBD";
                const prefix =
                  "title" in m ? m.title : `M${String(m.id).padStart(2, "0")}`;
                return (
                  <option key={m.id} value={m.id}>
                    {prefix} · {h} vs {a} ({m.day} Dec · {m.time} PKT)
                  </option>
                );
              })}
            </select>
          </label>
        )}

        <label>
          Backdrop Style
          <select
            value={bgStyle}
            onChange={(e) => setBgStyle(e.target.value as BgStyleId)}
          >
            {BG_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {mode === "result" && (
        <div className="editor-score-grid">
          <label>
            Home Goals
            <input
              type="number"
              min={0}
              max={99}
              value={customHomeGoals}
              onChange={(e) => setCustomHomeGoals(e.target.value)}
            />
          </label>
          <label>
            Away Goals
            <input
              type="number"
              min={0}
              max={99}
              value={customAwayGoals}
              onChange={(e) => setCustomAwayGoals(e.target.value)}
            />
          </label>
        </div>
      )}

      <div>
        <span className="ai-field-label">Poster Size</span>
        <div className="aspect-btn-group">
          {(Object.keys(DIMS) as AspectKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={
                aspect === key
                  ? "button primary compact-btn"
                  : "button secondary compact-btn"
              }
              onClick={() => setAspect(key)}
            >
              {DIMS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="ai-stage-box">
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {rendering ? (
          <div className="ai-skeleton" role="status">
            <Loader2 size={28} className="spin-icon" />
            <span>Rendering HD broadcast poster…</span>
          </div>
        ) : previewUrl ? (
          <img
            src={previewUrl}
            alt="Generated broadcast tournament poster"
            className="ai-preview-img"
          />
        ) : null}

        <div className="ai-stage-actions">
          <button
            type="button"
            className="button primary"
            disabled={rendering || !previewUrl}
            onClick={handleDownload}
          >
            <Download size={16} /> Download HD Poster (PNG)
          </button>

          <button
            type="button"
            className="button secondary"
            disabled={rendering}
            onClick={() => void renderPoster()}
          >
            <Sparkles size={15} /> Refresh Poster
          </button>
        </div>
      </div>
    </div>
  );
}
