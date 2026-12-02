"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarDays, CircleHelp, Crown, Flame, LockKeyhole, Menu, Shield, Swords, Trophy, Users, X, Pause, Play } from "lucide-react";
import gsap from "gsap";
import type { User } from "@supabase/supabase-js";
import { db } from "./db";
import { demoSeed, readDemo } from "./demo";
import { bracket, fixtures, standings, teamIds, teams, type Adjustment, type Score, type Team } from "./league";

type Request = {user_id:string; team:Team; status:"pending"|"approved"|"rejected"};
const links = [["Fixtures","fixtures"],["Standings","standings"],["Knockouts","knockouts"],["Rules","rules"]];

function Crest({id, size=38}:{id:Team;size?:number}) {
  // Original badges cropped from the organizer's tournament artwork.
  return <img className="crest" src={`/${id}.webp`} width={size} height={size} alt="" />;
}

export default function League() {
  const root = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [menu,setMenu] = useState(false);
  const [scores,setScores] = useState<Score[]>(db?[]:demoSeed);
  const [scoreError,setScoreError] = useState("");
  const [user,setUser] = useState<User|null>(null);
  const [organizer,setOrganizer] = useState(false);
  const [requests,setRequests] = useState<Request[]>([]);
  const [mode,setMode] = useState<"login"|"register">("login");
  const [filter,setFilter] = useState<Team|"all">("all");
  const [motion,setMotion] = useState(true);
  const [adjustments,setAdjustments] = useState<Adjustment[]>([]);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");

  const loadScores = useCallback(async () => {
    if (!db) return;
    const [result, points] = await Promise.all([db.from("results").select("*"), db.from("point_adjustments").select("team,delta,reason")]);
    if (!points.error) setAdjustments(points.data as Adjustment[]);
    if (result.error) setScoreError("Results could not be loaded. Try refreshing the page.");
    else {setScores(result.data);setScoreError("");}
  },[]);
  const loadAccount = useCallback(async (account:User) => {
    if (!db) return;
    const [role, claims] = await Promise.all([
      db.from("organizers").select("user_id").eq("user_id",account.id).maybeSingle(),
      db.from("team_requests").select("user_id,team,status"),
    ]);
    if (role.error || claims.error) setMessage("Could not load team account. Please reopen the portal.");
    setOrganizer(Boolean(role.data));
    setRequests((claims.data ?? []) as Request[]);
  },[]);
  useEffect(()=>{
    if (!db) {const demo=readDemo();setScores(demo.scores);setAdjustments(demo.points);return;}
    void loadScores();
    const refresh = window.setInterval(()=>{void loadScores();},30000);
    const {data:{subscription}} = db.auth.onAuthStateChange((_event,session)=>setUser(session?.user ?? null));
    return ()=>{subscription.unsubscribe();window.clearInterval(refresh);};
  },[loadScores]);
  useEffect(()=>{
    if (user) void loadAccount(user);
    else {setOrganizer(false);setRequests([]);}
  },[user,loadAccount]);
  useEffect(()=>{
    if (!motion) return;
    const media=gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)",()=>{
      gsap.from(".headline-line > span",{yPercent:110,rotate:4,stagger:.16,duration:1,ease:"power4.out"});
      gsap.to(".headline-glint",{backgroundPosition:"-170% 0",repeat:-1,duration:3,ease:"none"});
      gsap.from(".hero-copy > :not(h1)",{y:23,opacity:0,stagger:.095,duration:.7,ease:"power3.out"});
      gsap.fromTo(".stadium-beam",{xPercent:-100},{xPercent:210,duration:5.4,repeat:-1,ease:"none"});
      gsap.fromTo(".stadium-spark",{y:40,opacity:0},{y:-145,opacity:.86,duration:2.7,stagger:{each:.19,repeat:-1,yoyo:true},ease:"sine.inOut"});
      gsap.to(".hero-glow",{xPercent:20,yPercent:12,scale:1.22,duration:3.6,repeat:-1,yoyo:true,ease:"sine.inOut"});
      gsap.to(".hero-art",{scale:1.06,duration:7,repeat:-1,yoyo:true,ease:"sine.inOut"});
      const observer=new IntersectionObserver(entries=>{
        for (const entry of entries) if(entry.isIntersecting){
          gsap.fromTo(entry.target,{y:16},{y:0,duration:.55,ease:"power2.out"});
          observer.unobserve(entry.target);
        }
      },{threshold:.15});
      root.current?.querySelectorAll(".section-title").forEach(el=>observer.observe(el));
      return ()=>observer.disconnect();
    },root);
    return ()=>media.revert();
  },[motion]);

  const knockout = bracket(scores,adjustments);
  const rows = standings(scores,adjustments);
  const played = scores.filter(s=>s.match_id<=15).length;
  const next = fixtures.find(f=>!scores.some(s=>s.match_id===f.id));
  const nextKnockout = knockout.find(f=>!scores.some(s=>s.match_id===f.id));
  const upcoming = next ?? nextKnockout;
  const shown = fixtures.filter(f=>filter==="all"||f.home===filter||f.away===filter);
  const own = requests.find(r=>r.user_id===user?.id);
  const finale = knockout[2];
  const finalScore = scores.find(s=>s.match_id===18);
  const champion = finalScore ? finalScore.home_goals===finalScore.away_goals ? finalScore.shootout_winner : finalScore.home_goals>finalScore.away_goals ? finale.home : finale.away : null;

  function openPortal() {
    setMessage("");
    setMenu(false);
    if(user) void loadAccount(user);
    modal.current?.showModal();
  }
  async function authenticate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!db || busy) return;
    const fields=new FormData(event.currentTarget);
    const email=String(fields.get("email")).trim();
    const password=String(fields.get("password"));
    setBusy(true);setMessage("");
    try {
      if(mode==="register"){
        const {data,error}=await db.auth.signUp({email,password,options:{
          data:{selected_team:String(fields.get("team"))},emailRedirectTo:window.location.origin,
        }});
        setMessage(error?.message ?? (data.session?"Submit your team request below.":"Check your email to confirm your account, then sign in."));
      } else {
        const {error}=await db.auth.signInWithPassword({email,password});
        if(error) setMessage(error.message);
      }
    } finally {setBusy(false);}
  }
  async function claim(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!db || !user || busy) return;
    const team=String(new FormData(event.currentTarget).get("team"));
    const client=db;
    await action(async ()=>{
      const {error}=await client.from("team_requests").insert({user_id:user.id,team});
      if(!error) await loadAccount(user);
      return error?.message ?? "Team request sent to the organizer.";
    });
  }
  async function action(work:()=>Promise<string>) {
    if(busy) return;
    setBusy(true);setMessage("");
    try {setMessage(await work());}
    catch {setMessage("The request could not be completed. Try again.");}
    finally {setBusy(false);}
  }
  return <div ref={root}>
    <header className="top"><div className="shell top-inner relative">
      <a className="brand" href="#" aria-label="Dream League Soccor Season 1 home"><span className="brand-mark"><Crown size={22}/></span><span>DREAM LEAGUE<small>SOCCOR · SEASON 1</small></span></a>
      <nav className={menu?"nav open":"nav"} aria-label="Tournament">{links.map(([label,id])=><a href={`#${id}`} key={id} onClick={()=>setMenu(false)}>{label}</a>)}</nav>
      <div className="top-actions"><button className="button portal" onClick={openPortal}><LockKeyhole size={16}/> <span>{user?"My Portal":"Team Portal"}</span></button><button className="menu" onClick={()=>setMenu(!menu)} aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></div>
    </div></header>
    <main className="shell">
      <section className="hero">
        <div className="hero-art" aria-hidden="true"/><div className="hero-glow" aria-hidden="true"/><div className="hero-shade" aria-hidden="true"/>
        <div className="stadium-fx" aria-hidden="true"><span className="stadium-beam"/>{Array.from({length:13},(_,i)=><i key={i} className="stadium-spark" style={{left:`${48+i*4}%`,bottom:`${8+(i%4)*8}%`}}/>)}</div>
        <button className="motion-button" type="button" onClick={()=>setMotion(!motion)} aria-label={motion?"Pause stadium animation":"Play stadium animation"}>{motion?<Pause size={18}/>:<Play size={18}/>}</button>
        <div className="hero-copy">
          <div className="eyebrow"><span/> SEASON 01 <b> / </b> DECEMBER 2026</div>
          <h1><span className="headline-line"><span>DREAM LEAGUE</span></span><span className="headline-line"><span><em className="headline-glint">SOCCOR</em></span></span></h1>
          <p>Season 1 Tournament</p>
          <div className="hero-actions"><a href="#fixtures" className="button primary"><CalendarDays size={18}/> View Fixtures</a><a href="#standings" className="button secondary"><Trophy size={18}/> Standings</a></div>
        </div>
        <div className="arena-orbit" aria-hidden="true"/><div className="hero-date"><span>04–14 DEC</span><small>PAKISTAN TIME</small></div>
      </section>
      <div className="metrics">
        <div><span className="metric-icon"><Users size={22}/></span><div><strong>06</strong><span>Teams</span></div></div>
        <div><span className="metric-icon"><Swords size={22}/></span><div><strong>18</strong><span>Total matches</span></div></div>
        <div><span className="metric-icon gold"><Trophy size={22}/></span><div><strong>Rs 600</strong><span>Winner’s prize</span></div></div>
      </div>
      <div className="grid-main">
        <section id="fixtures">
          <div className="section-title"><div><div className="kicker"><CalendarDays size={15}/> MATCH CENTRE</div><h2>Fixtures</h2></div><select aria-label="Filter fixtures by team" value={filter} onChange={e=>setFilter(e.target.value as Team|"all")}><option value="all">All teams</option>{teamIds.map(id=><option value={id} key={id}>{teams[id]}</option>)}</select></div>
          {upcoming && <div className="next"><span><Flame size={18}/> NEXT FIXTURE</span><strong>{upcoming.home?teams[upcoming.home]:"TBD"} <i>vs</i> {upcoming.away?teams[upcoming.away]:"TBD"}</strong><small>{upcoming.day} Dec · {"time" in upcoming?upcoming.time:"9:20 PM"} PKT</small></div>}
          {champion && <div className="next"><span><Crown size={18}/> SEASON CHAMPION</span><strong>{teams[champion]}</strong></div>}
          <div className="match-list">{shown.map(f=>{
            const s=scores.find(r=>r.match_id===f.id);
            return <article className="match" key={f.id}><div className="match-meta"><span>M{String(f.id).padStart(2,"0")}</span><time dateTime={new Date(f.at).toISOString()}>{f.day} Dec · {f.time}</time>{s && <span className="official">FT</span>}</div>
              <div className="match-teams"><span><Crest id={f.home}/>{teams[f.home]}</span><b>{s?`${s.home_goals} : ${s.away_goals}`:"VS"}</b><span>{teams[f.away]}<Crest id={f.away}/></span></div></article>;
          })}</div>
        </section>
        <section id="standings">
          <div className="section-title"><div><div className="kicker"><Trophy size={15}/> GROUP STAGE</div><h2>Points Table</h2></div></div>
          {!db && <p className="demo-notice">Demo standings · sample results</p>}
          {scoreError && <p role="alert">{scoreError}</p>}
          <div className="table-card">
            <div className="table-overflow"><table><thead><tr><th>#</th><th>Team</th><th title="Played">P</th><th title="Won">W</th><th title="Drawn">D</th><th title="Lost">L</th><th title="Goal difference">GD</th><th>Pts</th></tr></thead>
            <tbody>{rows.map((r,i)=><tr key={r.id} className={(played>0||adjustments.length>0)&&i<4?"qualifying":""}><td>{(played||adjustments.length)?i+1:"–"}</td><th scope="row"><Crest id={r.id} size={28}/>{teams[r.id]}</th><td>{r.p}</td><td>{r.w}</td><td>{r.d}</td><td>{r.l}</td><td>{r.gd>0?"+":""}{r.gd}</td><td>{r.pts}</td></tr>)}</tbody></table></div>
            <div className="table-note"><span/> {played}/15 played · Top 4 qualify</div>
          </div>
        </section>
      </div>
      <section id="knockouts" className="wide-section">
        <div className="section-title"><div><div className="kicker"><Swords size={15}/> ELIMINATION STAGE</div><h2>Knockout Bracket</h2></div></div>
        <div className="bracket">{knockout.map(f=>{
          const s=scores.find(r=>r.match_id===f.id);
          return <article className={f.id===18?"bracket-card final":"bracket-card"} key={f.id}><div className="match-meta"><span>{f.title}</span><time>{f.day} Dec · 9:20 PM</time></div>
          <div className="bracket-side">{f.home?<Crest id={f.home}/>:<Shield size={20}/>} {f.home?teams[f.home]:f.homeLabel}<b>{s?.home_goals ?? "–"}</b></div>
          <div className="bracket-side">{f.away?<Crest id={f.away}/>:<Shield size={20}/>} {f.away?teams[f.away]:f.awayLabel}<b>{s?.away_goals ?? "–"}</b></div>
          {s?.shootout_winner && <p className="compact">{teams[s.shootout_winner]} won on penalties</p>}</article>;
        })}</div>
      </section>
      <section id="rules" className="wide-section">
        <div className="section-title"><div><div className="kicker"><CircleHelp size={15}/> TOURNAMENT FORMAT</div><h2>Match Rules</h2></div></div>
        <div className="rules">
          <details><summary>How are points calculated?</summary><p>Win = 3 points, draw = 1, loss = 0. Ties are ranked by goal difference, then goals scored, then team ID if still level.</p></details>
          <details><summary>How do the knockouts work?</summary><p>After all 15 group results are published, 1st plays 4th and 2nd plays 3rd. Both winners meet in the final. A tied knockout result requires a penalty shootout winner.</p></details>
          <details><summary>How does my team get access?</summary><p>Register with an email, confirm it, sign in and request one of the six fixed team slots. The organizer reviews each request.</p></details>
        </div>
      </section>
    </main>
    <footer className="shell footer flex flex-wrap"><span><Crown size={17}/> DREAM LEAGUE SOCCOR</span><span>Season 01 · 2026</span></footer>
    <dialog ref={modal} className="dialog" onClick={e=>{if(e.target===e.currentTarget) modal.current?.close();}}>
      <div className="dialog-body">
        <div className="dialog-title"><div><div className="kicker"><LockKeyhole size={15}/> SEASON 01</div><h2>{user&&organizer?"Organizer Portal":"Team Portal"}</h2></div><button className="icon-button" onClick={()=>modal.current?.close()} aria-label="Close portal"><X/></button></div>
        {!db ? <p>Team registration and official scores will open once Supabase is connected.</p> : !user ? <>
          <div className="tabs"><button aria-pressed={mode==="login"} onClick={()=>{setMode("login");setMessage("");}}>Sign in</button><button aria-pressed={mode==="register"} onClick={()=>{setMode("register");setMessage("");}}>Register</button></div>
          <form onSubmit={authenticate}>
            {mode==="register" && <label>Team<select name="team" required defaultValue=""><option value="" disabled>Choose your team</option>{teamIds.map(id=><option key={id} value={id}>{teams[id]}</option>)}</select></label>}
            <label>Email<input name="email" type="email" autoComplete="email" required/></label>
            <label>Password<input name="password" type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength={mode==="register"?8:undefined} required/></label>
            <button className="button primary" disabled={busy}>{mode==="login"?"Sign in":"Create account"}</button>
          </form>
        </> : <>
          <div className="account"><span>{user.email}</span><button className="button secondary" onClick={()=>void action(async()=>{const result=await db.auth.signOut();return result.error?.message ?? "Signed out.";})}>Sign out</button></div>
          {!organizer && (own ? <><p><strong>{teams[own.team]}</strong> · {own.status}</p>{own.status==="approved" && <div className="team-schedule"><h3>Your fixtures</h3>{fixtures.filter(f=>f.home===own.team||f.away===own.team).map(f=><p key={f.id}>{teams[f.home===own.team?f.away:f.home]} · {f.day} Dec · {f.time} PKT</p>)}</div>}</> :
            <form onSubmit={claim}><label>Request a team<select name="team" required defaultValue={user.user_metadata.selected_team??""}><option value="" disabled>Choose your team</option>{teamIds.map(id=><option key={id} value={id}>{teams[id]}</option>)}</select></label><button className="button primary" disabled={busy}>Submit request</button></form>)}
          {organizer && <>
            <a className="button secondary mt-3" href="/admin/">Open Admin Portal</a>
            <h3>Team requests</h3>
            {requests.length===0 && <p>No team requests yet.</p>}
            {requests.map(r=><div className="request" key={r.user_id}><div><strong>{teams[r.team]}</strong> · {r.status}<small>{r.user_id}</small></div><div className="request-actions">{(["approved","rejected"] as const).filter(status=>status!==r.status).map(status=><button key={status} className="button secondary" disabled={busy} onClick={()=>void action(async()=>{const {error}=await db.from("team_requests").update({status}).eq("user_id",r.user_id);if(!error) await loadAccount(user);return error?.message ?? "Request updated.";})}>{status==="approved"?"Approve":"Reject"}</button>)}</div></div>)}
          </>}
        </>}
        {message && <p className="message" role="status">{message}</p>}
      </div>
    </dialog>
  </div>;
}
