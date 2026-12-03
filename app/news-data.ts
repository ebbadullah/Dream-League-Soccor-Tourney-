export type NewsCategory =
  | "Match Report"
  | "Announcement"
  | "Squads"
  | "Knockout Watch"
  | "Tournament";

export type NewsArticle = {
  id: number;
  title: string;
  category: NewsCategory;
  summary: string;
  body: string;
  image_url: string | null;
  featured: boolean;
  created_at: string;
};

export const dummyNews: NewsArticle[] = [
  {
    id: 1,
    title: "Floodlights Ready: Dream League Soccor Season 1 Kicks Off Dec 4",
    category: "Tournament",
    summary:
      "Six heavyweight clubs lock in for 15 group-stage clashes and three knockout nights under Pakistan Standard Time floodlights.",
    body:
      "The wait is over. Dream League Soccor Season 1 officially opens on December 4 at 9:20 PM PKT with Croatia facing Argentina in the curtain-raiser, followed by Barcelona against Baloch United at 10:20 PM PKT.\n\nAll six clubs will compete in a single round-robin league table from December 4 to December 11. Only the top four sides advance to the elimination semi-finals on December 12 and 13, culminating in the Grand Final on December 14 for the Rs 600 winner's prize.",
    image_url: "/arena.webp",
    featured: true,
    created_at: "2026-12-03T10:00:00Z",
  },
  {
    id: 2,
    title: "Title Contenders: Croatia & Argentina Set for Opening Night Clash",
    category: "Match Report",
    summary:
      "Matchday 1 opens with a high-stakes tactical battle as Croatia and Argentina chase an early three-point cushion.",
    body:
      "With only five group matches per club, every point in the opening week carries massive weight. Croatia and Argentina headline Matchday 1 at 9:20 PM PKT.\n\nA fast start not only builds momentum toward the top-four cutoff, but also shapes goal difference — the primary tie-breaker if clubs finish level on points.",
    image_url: "/croatia.webp",
    featured: false,
    created_at: "2026-12-03T08:30:00Z",
  },
  {
    id: 3,
    title: "Knockout Rules Confirmed: Penalty Shootouts Decide Tied Ties",
    category: "Knockout Watch",
    summary:
      "Organizers confirm strict tie-breaker hierarchy and mandatory penalty shootouts for drawn semi-finals and the Grand Final.",
    body:
      "Once all 15 group results are official, seeds 1st vs 4th and 2nd vs 3rd will meet in the semi-finals. While group matches award one point each for a draw, no knockout tie can end level.\n\nIf scores are tied at full time in the semi-finals or the December 14 Grand Final, the winner will be decided immediately by a penalty shootout.",
    image_url: "/argentina.webp",
    featured: false,
    created_at: "2026-12-02T19:15:00Z",
  },
  {
    id: 4,
    title: "Velorex FC & Al-Nassr FC Eye Dark-Horse Run in Group Stage",
    category: "Squads",
    summary:
      "Both clubs wrap up final preparations ahead of their December 5 showdown under the 9:20 PM PKT floodlights.",
    body:
      "Velorex FC and Al-Nassr FC enter Season 1 with ambitions to disrupt the traditional favorites. Their Matchday 2 meeting on December 5 could prove pivotal in the race for the top four.\n\nClub managers can track their verified fixture schedules and live standings directly inside the Team Dashboard.",
    image_url: "/velorex.webp",
    featured: false,
    created_at: "2026-12-02T14:00:00Z",
  },
];
