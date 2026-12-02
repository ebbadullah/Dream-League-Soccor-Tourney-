"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Clipboard, LockKeyhole } from "lucide-react";
import { db } from "../db";
import { demoSeed, readDemo, saveDemo } from "../demo";
import { bracket, fixtures, standings, teams, teamIds, type Adjustment, type Score, type Team } from "../league";

const client=db;
export default function AdminPortal() {
  const [access,setAccess]=useState("Checking session…");
  const [admin,setAdmin]=useState(false);
  const [signedIn,setSignedIn]=useState(false);
  const [scores,setScores]=useState<Score[]>(client?[]:demoSeed);
  const [points,setPoints]=useState<Adjustment[]>([]);
  const [day,setDay]=useState(4);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  async function refresh() {
    if (!client) return;
    const [results,adjustments]=await Promise.all([client.from("results").select("*"),client.from("point_adjustments").select("team,delta,reason")]);
    if (results.error || adjustments.error) throw new Error(results.error?.message ?? adjustments.error?.message);
    setScores(results.data as Score[]);
    setPoints(adjustments.data as Adjustment[]);
  }
  useEffect(()=>{
    if (!client) {const demo=readDemo();setScores(demo.scores);setPoints(demo.points);return;}
    let version=0;
    let timer:ReturnType<typeof setTimeout>;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
      const current=++version;
      clearTimeout(timer);
      setSignedIn(Boolean(session));
      if (!session) {setAdmin(false);setAccess("");return;}
      timer=setTimeout(async ()=>{
        const result=await client.from("organizers").select("user_id").eq("user_id",session.user.id).maybeSingle();
        if (current!==version) return;
        if (!result.data) {setAdmin(false);setAccess(result.error?.message ?? "Organizer access required.");return;}
        try {await refresh();if(current===version){setAdmin(true);setAccess("");}}
        catch(error){if(current===version){setAdmin(false);setAccess(String(error));}}
      },0);
    });
    return ()=>{version++;clearTimeout(timer);subscription.unsubscribe();};
  },[]);

  async function run(work:()=>Promise<string>) {
    if (busy) return;
    setBusy(true);setNotice("");
    try {setNotice(await work());}
    catch(error) {setNotice(error instanceof Error?error.message:String(error));}
    finally {setBusy(false);}
  }
  function login(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    void run(async ()=>{
      const {error}=await client!.auth.signInWithPassword({email:String(form.get("email")).trim(),password:String(form.get("password"))});
      return error?.message ?? "";
    });
  }
  const matches=[...fixtures,...bracket(scores,points)].filter(f=>f.day===day);
  const rows=standings(scores,points);
  const table=rows.map((r,i)=>[scores.some(s=>s.match_id<=15)||points.length?i+1:"–",teams[r.id],r.p,r.w,r.d,r.l,r.gd,r.pts].join(" | ")).join("\n");
  const prompt=[
    "Create a 1080 × 1350 portrait esports standings graphic for Dream League Soccor Season 1.",
    "Use a dark stadium, acid-lime accents, condensed sports lettering, and high-contrast white text.",
    "Headline: POINTS TABLE. Reproduce every team name and number in the following table exactly. Keep the rows in order and add no logos, results, or extra rows.",
    "Rank | Team | P | W | D | L | GD | Pts",table,
  ].join("\n");
  function storeDemo(nextScores:Score[],nextPoints:Adjustment[]) {
    saveDemo(nextScores,nextPoints);
    setScores(nextScores);
    setPoints(nextPoints);
  }
  function hasDependentScores(id:number) {
    return scores.some(s=>id<=15?s.match_id>=16:id<=17&&s.match_id===18);
  }
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const entries=matches.flatMap(f=>{
      const home=form.get("home-"+f.id),away=form.get("away-"+f.id);
      if ((home===null||home==="")&&(away===null||away==="")) return [];
      return [{match_id:f.id, home_goals:home===""||home===null?null:Number(home),away_goals:away===""||away===null?null:Number(away),shootout_winner:home===away?form.get("penalty-"+f.id)||null:null}];
    });
    if (!entries.length || entries.some(e=>e.home_goals===null||e.away_goals===null)) {setNotice("Enter both scores for each match you want to publish.");return;}
    void run(async ()=>{
      if (!client) {
        if (entries.some(e=>hasDependentScores(e.match_id))) return "Clear dependent knockout results first.";
        for (const e of entries) {
          const fixture=matches.find(f=>f.id===e.match_id)!;
          if (e.match_id>=16 && e.home_goals===e.away_goals && e.shootout_winner!==fixture.home && e.shootout_winner!==fixture.away) return "Select the penalty winner for the tied knockout.";
        }
        const changes=entries.map(e=>({...e,home_goals:e.home_goals!,away_goals:e.away_goals!,shootout_winner:e.shootout_winner as Team|null}));
        storeDemo([...scores.filter(s=>!changes.some(e=>e.match_id===s.match_id)),...changes],points);
        return "Demo scores saved in this tab.";
      }
      const {error}=await client.rpc("publish_day_scores",{p_scores:entries});
      if(error) return error.message;
      await refresh();
      return "Matchday scores published.";
    });
  }
  function adjust(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    void run(async ()=>{
      const adjustment={team:String(form.get("team")) as Team,delta:Number(form.get("delta")),reason:String(form.get("reason")).trim()};
      if(!adjustment.delta||!adjustment.reason) return "Enter a non-zero adjustment and a reason.";
      if (!client) {
        if (scores.some(s=>s.match_id>=16)) return "Clear knockout results before adjusting points.";
        storeDemo(scores,[...points,adjustment]);
        return "Demo points updated.";
      }
      const {error}=await client.rpc("add_point_adjustment",{p_team:adjustment.team,p_delta:adjustment.delta,p_reason:adjustment.reason});
      if(error) return error.message;
      await refresh();
      return "Points adjustment published.";
    });
  }

  return <main className="shell admin-shell">
    <a href="/" className="button secondary">Tournament home</a>
    <div className="kicker mt-6"><LockKeyhole size={16}/> DREAM LEAGUE SOCCOR SEASON 1</div><h1>Admin Portal</h1>
    {!client && <div className="demo-notice">Demo admin · sample scores and edits stay in this tab. <button className="button secondary" onClick={()=>{storeDemo(demoSeed,[]);setNotice("Demo reset.");}}>Reset demo</button></div>}
    {client && <>
      {access && <p role="status">{access}</p>}
      {signedIn && <button className="button secondary" disabled={busy} onClick={()=>void run(async()=>{const {error}=await client.auth.signOut();return error?.message??"";})}>Sign out</button>}
      {!access && !signedIn && <form className="admin-card" onSubmit={login}><h2>Organizer sign in</h2><label>Email<input name="email" type="email" autoComplete="email" required/></label><label>Password<input name="password" type="password" autoComplete="current-password" required/></label><button className="button primary" disabled={busy}>Sign in</button></form>}
    </>}
    {(!client||admin) && <div className="admin-grid">
        <section className="admin-card"><h2>Publish Matchday</h2>
          <label>Matchday (PKT)<select value={day} disabled={busy} onChange={e=>setDay(Number(e.target.value))}>{Array.from({length:11},(_,i)=>i+4).map(d=><option key={d} value={d}>{d} December</option>)}</select></label>
          <form key={day+"-"+JSON.stringify(scores)} onSubmit={save}>
            {matches.map(f=>{
              const saved=scores.find(s=>s.match_id===f.id);
              return <fieldset className="admin-match" key={f.id} disabled={busy||!f.home||!f.away}><legend>{"title" in f?f.title:"Match "+f.id+" · "+f.time} · {saved?"Published":"Awaiting score"}</legend>
                <div className="score-fields"><label>{f.home?teams[f.home]:"Home TBD"}<input type="number" min="0" max="99" name={"home-"+f.id} defaultValue={saved?.home_goals}/></label><label>{f.away?teams[f.away]:"Away TBD"}<input type="number" min="0" max="99" name={"away-"+f.id} defaultValue={saved?.away_goals}/></label></div>
                {f.id>=16&&f.home&&f.away&&<label>Penalty winner if tied<select name={"penalty-"+f.id} defaultValue={saved?.shootout_winner??""}><option value="">None</option><option value={f.home}>{teams[f.home]}</option><option value={f.away}>{teams[f.away]}</option></select></label>}
                {saved && <button className="button secondary mt-2" type="button" onClick={()=>{if(window.confirm("Clear this official result?")) void run(async()=>{
                  if(!client) {
                    if(hasDependentScores(f.id)) return "Clear dependent knockout results first.";
                    storeDemo(scores.filter(s=>s.match_id!==f.id),points);
                    return "Demo result cleared.";
                  }
                  const {error}=await client.rpc("clear_score",{p_match:f.id});
                  if(error) return error.message;
                  await refresh();
                  return "Result cleared.";
                });}}>Clear result</button>}
              </fieldset>;
            })}
            <button className="button primary" disabled={busy||matches.every(f=>!f.home||!f.away)}>Publish entered scores</button>
          </form>
        </section>
        <section className="admin-card"><h2>Points Adjustment</h2><form onSubmit={adjust}>
          <label>Team<select name="team">{teamIds.map(id=><option key={id} value={id}>{teams[id]}</option>)}</select></label><label>Points to add or deduct<input type="number" name="delta" min="-99" max="99" required/></label><label>Reason<input name="reason" maxLength={160} required/></label><button className="button primary" disabled={busy}>Publish adjustment</button>
        </form></section>
        <section className="admin-card admin-prompt"><h2>Standings Image Prompt</h2><p>Copy the prompt with the current standings into your image generator.</p><textarea aria-label="Standings image prompt" readOnly value={prompt} rows={11}/><button className="button secondary" disabled={busy} onClick={()=>void run(async()=>{await navigator.clipboard.writeText(prompt);return "Image prompt copied.";})}><Clipboard size={16}/> Copy image prompt</button></section>
      </div>}
    {notice&&<p className="message" role="status">{notice}</p>}
  </main>;
}
