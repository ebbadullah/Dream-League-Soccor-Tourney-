export const teams = {
  croatia: "Croatia",
  argentina: "Argentina",
  barcelona: "Barcelona",
  baloch: "Baloch United",
  velorex: "Velorex FC",
  alnassr: "Al-Nassr FC",
} as const;

export type Team = keyof typeof teams;
export const teamIds = Object.keys(teams) as Team[];

const schedule: [number, boolean, Team, Team][] = [
  [4, false, "croatia", "argentina"],
  [4, true, "barcelona", "baloch"],
  [5, false, "velorex", "alnassr"],
  [5, true, "croatia", "barcelona"],
  [6, false, "argentina", "velorex"],
  [6, true, "baloch", "alnassr"],
  [7, false, "croatia", "baloch"],
  [7, true, "barcelona", "velorex"],
  [8, false, "argentina", "alnassr"],
  [8, true, "croatia", "velorex"],
  [9, false, "argentina", "baloch"],
  [9, true, "barcelona", "alnassr"],
  [10, false, "croatia", "alnassr"],
  [10, true, "argentina", "barcelona"],
  [11, false, "baloch", "velorex"],
];

export const fixtures = schedule.map(([day, late, home, away], i) => ({
  id: i + 1,
  home,
  away,
  day,
  time: late ? "10:20 PM" : "9:20 PM",
  at: Date.UTC(2026, 11, day, late ? 17 : 16, 20),
}));

export const matchdays = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;

export type Adjustment = {
  id?: number;
  team: Team;
  delta: number;
  reason: string;
  created_at?: string;
};

export type Score = {
  match_id: number;
  home_goals: number;
  away_goals: number;
  shootout_winner: Team | null;
};

export type TeamRequest = {
  user_id: string;
  team: Team;
  status: "pending" | "approved" | "rejected";
  custom_name?: string | null;
  logo_url?: string | null;
  entry_fee_confirmed?: boolean;
};

export function formatMatchday(day: number, long = false) {
  return long ? `${day} December 2026` : `${day} Dec`;
}

export function standings(scores: Score[], adjustments: Adjustment[] = []) {
  const rows = teamIds.map((id) => ({
    id,
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0,
  }));

  for (const f of fixtures) {
    const score = scores.find((s) => s.match_id === f.id);
    if (!score) continue;
    const sides = [
      [f.home, score.home_goals, score.away_goals],
      [f.away, score.away_goals, score.home_goals],
    ] as const;
    for (const [id, gf, ga] of sides) {
      const row = rows.find((r) => r.id === id)!;
      row.p++;
      row.gf += gf;
      row.ga += ga;
      row.gd += gf - ga;
      if (gf > ga) {
        row.w++;
        row.pts += 3;
      } else if (gf === ga) {
        row.d++;
        row.pts++;
      } else {
        row.l++;
      }
    }
  }

  for (const change of adjustments) {
    const row = rows.find((r) => r.id === change.team);
    if (row) row.pts += change.delta;
  }

  return rows.sort(
    (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.id.localeCompare(b.id)
  );
}

export function bracket(scores: Score[], adjustments: Adjustment[] = []) {
  const group = standings(scores, adjustments);
  const complete = group.every((row) => row.p === 5);
  const seeded = (i: number) => (complete ? group[i].id : null);
  const semi = [
    {
      id: 16,
      day: 12,
      time: "9:20 PM",
      title: "Semi-final 1",
      home: seeded(0),
      away: seeded(3),
      homeLabel: "1st place",
      awayLabel: "4th place",
    },
    {
      id: 17,
      day: 13,
      time: "9:20 PM",
      title: "Semi-final 2",
      home: seeded(1),
      away: seeded(2),
      homeLabel: "2nd place",
      awayLabel: "3rd place",
    },
  ];
  const winner = (f: (typeof semi)[number]) => {
    const s = scores.find((r) => r.match_id === f.id);
    if (!s) return null;
    return s.home_goals === s.away_goals
      ? s.shootout_winner
      : s.home_goals > s.away_goals
        ? f.home
        : f.away;
  };
  return [
    ...semi,
    {
      id: 18,
      day: 14,
      time: "9:20 PM",
      title: "Grand Final",
      home: winner(semi[0]),
      away: winner(semi[1]),
      homeLabel: "Winner SF1",
      awayLabel: "Winner SF2",
    },
  ];
}

export function buildStandingsPrompt(scores: Score[], adjustments: Adjustment[] = []) {
  const rows = standings(scores, adjustments);
  const hasRank = scores.some((s) => s.match_id <= 15) || adjustments.length > 0;
  const table = rows
    .map((r, i) =>
      [hasRank ? i + 1 : "–", teams[r.id], r.p, r.w, r.d, r.l, r.gd, r.pts].join(" | ")
    )
    .join("\n");

  return [
    "Create a 1080 × 1350 portrait esports standings graphic for Dream League Soccor Season 1.",
    "Use a dark stadium, acid-lime accents, condensed sports lettering, and high-contrast white text.",
    "Headline: POINTS TABLE. Reproduce every team name and number in the following table exactly. Keep the rows in order and add no logos, results, or extra rows.",
    "Rank | Team | P | W | D | L | GD | Pts",
    table,
  ].join("\n");
}

export function buildFixturePrompt(match: {
  id: number;
  day: number;
  time: string;
  home: Team | null;
  away: Team | null;
  title?: string;
  homeLabel?: string;
  awayLabel?: string;
}) {
  const homeName = match.home ? teams[match.home] : (match.homeLabel ?? "TBD");
  const awayName = match.away ? teams[match.away] : (match.awayLabel ?? "TBD");
  const stage = match.title ?? `MATCH ${String(match.id).padStart(2, "0")} · GROUP STAGE`;

  return [
    `Create a bold esports matchday poster for Dream League Soccor Season 1 (${stage}).`,
    `Main matchup text: "${homeName} VS ${awayName}".`,
    `Date and kickoff time below the matchup: "${match.day} DECEMBER 2026 · ${match.time} PKT".`,
    "Dark stadium floodlights, acid-lime accents (#d1fb53), condensed sports typography, dramatic football atmosphere.",
  ].join("\n");
}
