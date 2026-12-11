"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { CircleAlert, LayoutGrid, SearchIcon, ShieldCheck, X } from "lucide-react";
import { getGuardianStats } from "../../../data";

const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutGrid },
  { label: "Investigation", href: "/dashboard/investigation", icon: SearchIcon },
  { label: "Alerts", href: "/dashboard/alerts", icon: CircleAlert },
];
interface SidebarProps { mobileOpen: boolean; onMobileClose: () => void; }
export default function Sidebar({mobileOpen,onMobileClose}: SidebarProps) {
  const pathname=usePathname();
  const ref=useRef<HTMLElement>(null);
  const [alertCount,setAlertCount]=useState<number|null>(null);
  useEffect(()=>{
    const controller=new AbortController();let active=true;let timer:ReturnType<typeof setTimeout>;
    async function load(){try{const s=await getGuardianStats(controller.signal);if(active)setAlertCount(s.alert_events);}catch{if(active)setAlertCount(null);}finally{if(active)timer=setTimeout(load,2000);}}
    load();return()=>{active=false;controller.abort();clearTimeout(timer);};
  },[]);
  useEffect(()=>{const ctx=gsap.context(()=>{gsap.from(".guardian-nav-item",{x:-12,opacity:0,duration:.35,stagger:.06});},ref);return()=>ctx.revert();},[]);
  return <>
    {mobileOpen&&<div className="fixed inset-0 z-30 bg-black/55 md:hidden" onClick={onMobileClose}/>}
    <aside ref={ref} className={`fixed top-0 left-0 z-40 h-full flex flex-col w-[220px] md:w-16 lg:w-[220px] transition-transform ${mobileOpen?"translate-x-0":"-translate-x-full"} md:translate-x-0`} style={{background:"var(--color-surface)",borderRight:"1px solid var(--color-border-subtle)"}}>
      <div className="flex items-center gap-3 px-4 py-5" style={{borderBottom:"1px solid var(--color-border-subtle)"}}><span className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center" style={{background:"var(--color-indigo-dim)",color:"var(--color-indigo-bright)",border:"1px solid var(--color-indigo-mid)"}}><ShieldCheck size={20}/></span><span className="text-sm font-semibold md:hidden lg:block">Nexus Guardian</span><button onClick={onMobileClose} className="ml-auto md:hidden" aria-label="Close navigation"><X size={17}/></button></div>
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">{NAV_ITEMS.map(item=>{const active=pathname===item.href || (item.href==="/dashboard/investigation"&&pathname.startsWith("/dashboard/investigate/"));const Icon=item.icon;return <Link key={item.href} href={item.href} title={item.label} aria-current={active?"page":undefined} onClick={onMobileClose} className="guardian-nav-item flex items-center gap-3 px-3 py-3 rounded-lg text-sm" style={{background:active?"var(--color-indigo-dim)":"transparent",color:active?"var(--color-indigo-bright)":"var(--color-text-muted)"}}><Icon size={18} className="shrink-0"/><span className="md:hidden lg:block">{item.label}</span>{item.label==="Alerts"&&alertCount!==null&&alertCount>0&&<span className="ml-auto px-1.5 py-0.5 rounded-full text-xs md:hidden lg:block" style={{background:"var(--color-crimson-dim)",color:"var(--color-crimson-bright)"}}>{alertCount}</span>}</Link>;})}</nav>
      <div className="px-4 py-4 text-[11px] md:hidden lg:block" style={{color:"var(--color-text-muted)",borderTop:"1px solid var(--color-border-subtle)"}}>MCP Behavioral Security</div>
    </aside>
  </>;
}
