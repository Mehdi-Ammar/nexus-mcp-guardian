"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { SearchIcon, X, ShieldAlert, ActivityIcon, ArrowRight } from "lucide-react";
import { getGuardianEvents, getGuardianAlerts, type GuardianEvent } from "../../../data";

const panel = { background: "var(--color-surface)", border: "1px solid var(--color-border-subtle)" };
const muted = { color: "var(--color-text-muted)" };
const field = { background: "var(--color-elevated)", border: "1px solid var(--color-border-dim)", color: "var(--color-text-primary)" };
function severity(score: number) { return score >= 60 ? "High" : score >= 30 ? "Medium" : "Low"; }
function riskColor(score: number) { return score >= 60 ? "#e05c6b" : score >= 30 ? "#e0a35c" : "#4db8a4"; }
function statusColor(status: string) { return status === "blocked" ? "#e05c6b" : status === "failed" ? "#e0a35c" : "#4db8a4"; }
function describe(e: GuardianEvent) {
  if (e.status === "blocked") return "Operation recorded as blocked.";
  if (e.risk_score >= 30) return "Elevated behavioral risk recorded at execution.";
  if (e.status === "failed") return "Tool execution failed.";
  return "Successful execution with low recorded risk.";
}

function Drawer({ event, close }: { event: GuardianEvent; close: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); closeRef.current?.focus(); }
    };
    window.addEventListener("keydown", key);
    const ctx = gsap.context(() => { gsap.fromTo(ref.current, { xPercent: 100 }, { xPercent: 0, duration: .35, ease: "power3.out" }); });
    return () => { ctx.revert(); window.removeEventListener("keydown", key); previous?.focus(); };
  }, [close]);
  return <>
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={close} />
    <aside ref={ref} role="dialog" aria-modal="true" aria-label="MCP event details" className="fixed top-0 right-0 z-50 h-full w-full max-w-[480px] overflow-y-auto p-6 space-y-5" style={panel}>
      <div className="flex items-center justify-between gap-4"><h2 className="text-lg font-semibold">Event investigation</h2><button ref={closeRef} onClick={close} aria-label="Close event details" className="p-2 rounded-lg" style={field}><X size={18}/></button></div>
      <div className="rounded-xl p-5" style={field}><p className="text-xs" style={muted}>Recorded risk</p><p className="text-4xl font-semibold mt-2" style={{color:riskColor(event.risk_score)}}>{event.risk_score}/100</p><p style={{color:riskColor(event.risk_score)}}>{severity(event.risk_score)} risk</p></div>
      <dl className="space-y-4">{[["Event ID",event.event_id],["Tool",event.tool_name],["Timestamp",new Date(event.timestamp).toLocaleString()],["Action",event.action_type.toUpperCase()],["Execution status",event.status.toUpperCase()],["Execution duration",`${event.execution_time_ms} ms`]].map(([label,value])=><div key={label} className="rounded-lg p-3" style={field}><dt className="text-xs mb-1" style={muted}>{label}</dt><dd className="text-sm font-mono break-all">{value}</dd></div>)}</dl>
      <div className="rounded-xl p-4" style={field}><h3 className="text-sm font-semibold mb-2">Security assessment</h3><p className="text-sm">{describe(event)}</p><p className="text-xs mt-3" style={muted}>Historical scores reflect global activity at execution. Specific detection reasons and user identities are not stored in the current event schema.</p></div>
    </aside>
  </>;
}

export default function EventViewer({ alertsOnly = false }: { alertsOnly?: boolean }) {
  const [events,setEvents] = useState<GuardianEvent[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [search,setSearch] = useState("");
  const [status,setStatus] = useState("all");
  const [risk,setRisk] = useState("all");
  const [selected,setSelected] = useState<string | null>(null);
  const [snapshot,setSnapshot] = useState<GuardianEvent | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const controller = new AbortController(); let active = true; let timer: ReturnType<typeof setTimeout>;
    async function load(){
      try { const data = await (alertsOnly ? getGuardianAlerts(controller.signal) : getGuardianEvents(controller.signal)); if(active){setEvents(data);setError("");} }
      catch(e){if(active)setError(e instanceof Error ? e.message : "Guardian API unavailable");}
      finally {if(active){setLoading(false);timer=setTimeout(load,2000);}}
    }
    load(); return ()=>{active=false;controller.abort();clearTimeout(timer);};
  },[alertsOnly]);
  useEffect(()=>{const ctx=gsap.context(()=>{gsap.from(".guardian-heading",{y:12,opacity:0,duration:.4});},root);return()=>ctx.revert();},[]);
  const filtered=useMemo(()=>events.filter(e=>{
    const q=search.trim().toLowerCase();
    return (!q || [e.event_id,e.tool_name,e.action_type,e.status].some(v=>v.toLowerCase().includes(q))) && (status==="all" || e.status===status) && (risk==="all" || severity(e.risk_score)===risk);
  }).sort((a,b)=>alertsOnly ? b.risk_score-a.risk_score || b.timestamp.localeCompare(a.timestamp) : b.timestamp.localeCompare(a.timestamp)),[events,search,status,risk,alertsOnly]);
  const detail=selected ? events.find(e=>e.event_id===selected) ?? snapshot : null;
  const close = useMemo(()=>()=>{setSelected(null);setSnapshot(null);},[]);
  const cards=alertsOnly ? [["Loaded alerts",events.length,"#a78bfa"],["High risk",events.filter(e=>e.risk_score>=60).length,"#e05c6b"],["Medium risk",events.filter(e=>e.risk_score>=30&&e.risk_score<60).length,"#e0a35c"],["Blocked",events.filter(e=>e.status==="blocked").length,"#e05c6b"]] as const : [["Loaded events",events.length,"#a78bfa"],["Successful",events.filter(e=>e.status==="success").length,"#4db8a4"],["Failed",events.filter(e=>e.status==="failed").length,"#e0a35c"],["Blocked",events.filter(e=>e.status==="blocked").length,"#e05c6b"]] as const;
  return <div ref={root} className="min-w-0 p-6 md:p-8 max-w-350 mx-auto space-y-5">
    <div className="guardian-heading flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-semibold flex items-center gap-2">{alertsOnly?<ShieldAlert size={22}/>:<ActivityIcon size={22}/>} {alertsOnly?"Guardian Security Alerts":"MCP Investigation"}</h1><p className="text-xs mt-1" style={muted}>{alertsOnly?"Elevated-risk and blocked operations":"Search and inspect recorded MCP tool executions"} · Latest 500 matching records</p></div><span className="text-xs" style={{color:error?"#e05c6b":loading?"#e0a35c":"#4db8a4"}}>● {error?"Disconnected":loading?"Connecting":"Live monitoring"}</span></div>
    {error&&<div role="alert" className="rounded-xl p-4 text-sm" style={{background:"#e05c6b18",color:"#e05c6b"}}>{error} — displayed records may be stale.</div>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{cards.map(([label,count,color])=><div key={label} className="rounded-xl p-4" style={panel}><p className="text-xs uppercase" style={muted}>{label}</p><p className="text-3xl font-semibold mt-2" style={{color}}>{loading?"—":count}</p></div>)}</div>
    <div className="rounded-xl p-4 flex flex-wrap gap-3" style={panel}><div className="flex items-center gap-2 flex-1 min-w-[180px] rounded-lg px-3" style={field}><SearchIcon size={16}/><input aria-label="Search events" className="w-full bg-transparent py-2 text-sm outline-none" placeholder="Search tool or event ID..." value={search} onChange={e=>setSearch(e.target.value)}/></div><select aria-label="Execution status" className="rounded-lg px-3 py-2 text-sm" style={field} value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="success">Successful</option><option value="failed">Failed</option><option value="blocked">Blocked</option></select><select aria-label="Risk level" className="rounded-lg px-3 py-2 text-sm" style={field} value={risk} onChange={e=>setRisk(e.target.value)}><option value="all">All risk levels</option><option>High</option><option>Medium</option><option>Low</option></select></div>
    <div className="rounded-2xl overflow-hidden" style={panel}><div className="p-5"><h2 className="text-sm font-semibold">{alertsOnly?"Flagged operations":"Execution history"}</h2><p className="text-xs mt-1" style={muted}>{filtered.length} matching records · {alertsOnly?"Highest risk first":"Newest first"}</p></div><div className="overflow-x-auto"><table className="w-full text-left text-sm" style={{minWidth:720}}><thead style={muted}><tr>{["Timestamp","Tool","Action","Status","Risk","Duration","Details"].map(h=><th key={h} className="px-4 py-3 text-xs font-medium">{h}</th>)}</tr></thead><tbody>{filtered.map(e=><tr key={e.event_id} style={{borderTop:"1px solid var(--color-border-subtle)"}}><td className="px-4 py-3 text-xs whitespace-nowrap">{new Date(e.timestamp).toLocaleString()}</td><td className="px-4 py-3 font-mono text-xs">{e.tool_name}</td><td className="px-4 py-3 text-xs uppercase">{e.action_type}</td><td className="px-4 py-3"><span className="rounded-md px-2 py-1 text-xs uppercase" style={{color:statusColor(e.status),background:`${statusColor(e.status)}18`}}>{e.status}</span></td><td className="px-4 py-3 font-semibold whitespace-nowrap" style={{color:riskColor(e.risk_score)}}>{e.risk_score}/100</td><td className="px-4 py-3 text-xs whitespace-nowrap">{e.execution_time_ms} ms</td><td className="px-4 py-3"><button className="flex items-center gap-1 text-xs" style={{color:"var(--color-indigo-bright)"}} onClick={()=>{setSnapshot(e);setSelected(e.event_id);}}>Investigate <ArrowRight size={14}/></button></td></tr>)}</tbody></table></div>{!filtered.length&&<p className="p-10 text-center text-sm" style={muted}>{loading?"Loading events...":error?"Unable to retrieve records.":"No records match your filters."}</p>}</div>
    <p className="text-xs text-center" style={muted}>Read-only investigation · Automatic refresh every 2 seconds</p>
    {detail&&<Drawer event={detail} close={close}/>}
  </div>;
}
