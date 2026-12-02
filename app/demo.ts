import type { Adjustment, Score } from "./league";

export const demoSeed: Score[] = [
  { match_id:1, home_goals:2, away_goals:1, shootout_winner:null },
  { match_id:2, home_goals:1, away_goals:1, shootout_winner:null },
];
const key="dls-admin-demo-v1";
export function readDemo():{scores:Score[];points:Adjustment[]} {
  try {
    const value=sessionStorage.getItem(key);
    if(value) return JSON.parse(value);
  } catch {}
  return {scores:demoSeed,points:[]};
}
export function saveDemo(scores:Score[],points:Adjustment[]) {
  sessionStorage.setItem(key,JSON.stringify({scores,points}));
}
