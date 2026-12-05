import {useEffect,useReducer,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {cells,initial,legal,line,play,replay,strategy,threats} from "../../frontend/src/engine/game";
import {best,type Result} from "../../frontend/src/engine/solver";
import {loadGamePreferences,saveGamePreferences} from "../../frontend/src/utils/useGamePreferences";
import {read,save} from "./i18n";
import {Dialog} from "./dialog";

type Action = {move:number} | {undo:number} | {reset:true};
function reducer(moves:number[],action:Action) {
  if ("reset" in action) return [];
  if ("undo" in action) return moves.slice(0,-action.undo);
  return legal(replay(moves)).includes(action.move) ? [...moves,action.move] : moves;
}
function restore(key:string): number[] {
  try { const moves = JSON.parse(read("sessionStorage",key) ?? "[]"); replay(moves); return moves; } catch {return []}
}
export function Game({tea}:{tea:boolean}) {
  const {t}=useTranslation();
  const mode=tea?"teaParty":"lunarOrbit";
  const key="moon-static-"+mode;
  const [moves,dispatch]=useReducer(reducer,key,restore);
  const [prefs,settings]=useState(loadGamePreferences);
  const pref=prefs[mode], display=pref.display, level=prefs.teaParty.aiLevel;
  const human=pref.travelerSide==="first"?"X":"O";
  const s=replay(moves), busy=tea && s.turn!==human && s.status==="playing";
  const [confirm,setConfirm]=useState<null|"reset"|"first"|"second">(null);
  const [hint,setHint]=useState<number|null>(null);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const generation=useRef(0);
  const worker=useRef<Worker|null>(null);
  const label=(player:string)=>t(player===human?"player.traveler":"player.columbina");
  const wins=s.status==="playing"?threats(s.own,s.opposing):[];
  const blocks=s.status==="playing"?threats(s.opposing,s.own):[];
  useEffect(()=>{saveGamePreferences(prefs)},[prefs]);
  useEffect(()=>{save("sessionStorage",key,JSON.stringify(moves));setHint(null)},[key,moves]);
  useEffect(()=>()=>worker.current?.terminate(),[]);
  useEffect(()=>{
    if (!busy || confirm) return;
    let active=true; const id=++generation.current;
    setError(false);
    const timer=setTimeout(()=>{
      const state=replay(moves);
      if(level!=="hard") {dispatch({move:strategy(state,level)});return;}
      try {
        worker.current ??= new Worker(new URL("../../frontend/src/engine/worker.ts",import.meta.url),{type:"module"});
        worker.current.onmessage=(e:MessageEvent<{id:number;results:Result[]}>)=>{if(active && e.data.id===id) dispatch({move:best(e.data.results).move})};
        worker.current.onerror=()=>{if(active) setError(true);worker.current?.terminate();worker.current=null};
        worker.current.postMessage({id,state});
      } catch {setError(true)}
    },180);
    return ()=>{active=false;clearTimeout(timer);
      // A pending message belongs to this turn only.
      if(worker.current && busy) {worker.current.onmessage=null;}
    };
  },[busy,confirm,level,moves,retry]);
  function reset(side= pref.travelerSide) {
    settings({...prefs,[mode]:{...pref,travelerSide:side}});
    dispatch({reset:true});setConfirm(null);
  }
  function request(value:"first"|"second"|"reset") {
    if(moves.length) setConfirm(value); else reset(value==="reset"?pref.travelerSide:value);
  }
  let previous=initial();
  const history=moves.map((position,i)=>{
    const next=play(previous,position);
    const player=label(previous.turn);
    const removed=previous.opposing.length===3 && next.status==="playing"?previous.opposing[0]:null;
    previous=next;
    return <li key={i}>{t(removed?"game.moveEventAfter":"game.moveEvent",{count:i+1,piece:player,position,removed})}</li>;
  });
  return <>
    <header className="app-header"><Link to="/" className="return-home-link">{t("common.backHome")}</Link><h1 className="app-title">{t(mode+".title")}</h1><p className="subtitle">{t(mode+".subtitle")}</p></header>
    <div className="game-main-layout"><div className="play-column">
      <div className="turn-banner" aria-live="polite"><strong>{busy?t("teaParty.thinking"):t(s.status==="playing"?"game.yourTurn":s.status==="draw"?"game.draw":"game.winner",{player:label(s.turn)})}</strong><span>{t("ux.progress",{count:s.ply})}</span></div>
      <section className="board-panel" aria-label={t("game.board")}><div className="board-stage"><div className="board-aura"/><div className="board-grid">{cells.map(c=>{
        const own=s.own.includes(c), occupied=own||s.opposing.includes(c);
        const traveler=own ? human===s.turn : human!==s.turn;
        const removing=display.removal && s.status==="playing" && s.opposing.length===3 && s.opposing[0]===c;
        const flags=[display.legal&&!occupied&&s.status==="playing"?"game.legal":"",display.wins&&wins.includes(c)?"game.winning":"",display.threats&&blocks.includes(c)?"game.threat":"",removing?"ux.removing":""].filter(Boolean);
        const classes=["game-cell",occupied?"has-piece piece-"+(traveler?"traveler":"columbina"):"",moves.at(-1)===c?"last-move":"",removing?"pending-removal":"",s.status==="won"&&line(s.own)?.includes(c)?"winning":""];
        return <button key={c} className={classes.join(" ")} aria-label={[t("game.position",{position:c}),...(occupied?[t(traveler?"player.traveler":"player.columbina")]:[]),...flags.map(k=>t(k))].join("; ")} disabled={busy||!legal(s).includes(c)} onClick={()=>dispatch({move:c})}>{display.numbers&&<span className="cell-number">{c}</span>}{occupied&&<span className="piece-label">{Math.ceil((moves.lastIndexOf(c)+1)/2)}</span>}<span className="cell-hints">{flags.map(k=><span className="cell-hint" key={k}>{t(k)}</span>)}</span></button>
      })}</div></div></section>
      <div className="game-actions button-row"><button onClick={()=>request("reset")}>{t("ux.restart")}</button><button disabled={!moves.length || (tea&&human==="O"&&moves.length===1)} onClick={()=>dispatch({undo:tea && moves.length>1 && (moves.length%2===0)===(human==="X")?2:1})}>{t("ux.undo")}</button></div>
      {error&&busy&&<button onClick={()=>setRetry(retry+1)}>{t("recovery.ai")}</button>}
      {s.status!=="playing"&&<section aria-label={t("game.result")}><h2>{t(s.status==="draw"?"game.draw":"game.winner",{player:label(s.turn)})}</h2><button onClick={()=>document.getElementById("history")?.scrollIntoView()}>{t("ux.viewHistory")}</button></section>}
    </div><aside className="game-side-stack">
      <details open><summary>{t("settings.configuration")}</summary>{(["first","second"] as const).map(side=><label key={side}><input type="radio" checked={pref.travelerSide===side} onChange={()=>request(side)}/>{t("settings."+side)}</label>)}
      {tea&&<select aria-label={t("ai.difficulty")} value={level} onChange={e=>settings({...prefs,teaParty:{...prefs.teaParty,aiLevel:e.target.value as typeof level}})}>{["easy","medium","hard"].map(l=><option key={l} value={l}>{t("difficulty."+l)}</option>)}</select>}</details>
      <details><summary>{t("settings.display")}</summary>{(Object.keys(display) as (keyof typeof display)[]).map(k=><label key={k}><input type="checkbox" checked={display[k]} onChange={()=>settings({...prefs,[mode]:{...pref,display:{...display,[k]:!display[k]}}})}/>{t("settings."+(k==="removal"?"preview":k))}</label>)}</details>
      <details open={!tea}><summary>{t("analysis.title")}</summary><p>{t("game.directWins")} · {wins.join(", ")||t("common.none")}</p><p>{t("game.realThreats")} · {blocks.join(", ")||t("common.none")}</p><button disabled={busy||s.status!=="playing"} onClick={()=>setHint(strategy(s,"medium"))}>{t("ai.hint")}</button>{hint&&<output>{t("ai.recommended")} · {hint}</output>}</details>
      <details open id="history"><summary>{t("history.title")}</summary>{moves.length?<ol>{history}</ol>:t("history.empty")}</details>
    </aside></div>
    {confirm&&<Dialog title={t("ux.confirmTitle")} close={()=>setConfirm(null)}><p>{t("ux.confirmBody")}</p><button onClick={()=>setConfirm(null)}>{t("ux.cancel")}</button><button onClick={()=>reset(confirm==="reset"?pref.travelerSide:confirm)}>{t("ux.confirm")}</button></Dialog>}
  </>;
}
