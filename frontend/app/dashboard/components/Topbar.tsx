"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ActivityIcon } from "lucide-react";
import { getGuardianStats } from "../../../data";
const PAGE_TITLES: Record<string,string> = {"/dashboard":"Overview","/dashboard/investigation":"Investigation","/dashboard/alerts":"Security Alerts","/dashboard/users":"Users (legacy)"};
export default function Topbar(){
  const pathname=usePathname();const ref=useRef<HTMLElement>(null);
  const [clock,setClock]=useState("");const [online,setOnline]=useState<boolean|null>(null);
  useEffect(()=>{const update=()=>setClock(new Date().toLocaleTimeString());update();const timer=setInterval(update,1000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{const controller=new AbortController();let active=true;let timer:ReturnType<typeof setTimeout>;async function check(){try{await getGuardianStats(controller.signal);if(active)setOnline(true);}catch{if(active)setOnline(false);}finally{if(active)timer=setTimeout(check,5000);}}check();return()=>{active=false;controller.abort();clearTimeout(timer);};},[]);
  useEffect(()=>{const ctx=gsap.context(()=>{gsap.fromTo(ref.current,{y:-15,opacity:0},{y:0,opacity:1,duration:.4});});return()=>ctx.revert();},[]);
  const color=online===null?"#e0a35c":online?"#4db8a4":"#e05c6b";
  return <header ref={ref} className="sticky top-0 z-20 flex items-center gap-4 px-6 h-14.5 shrink-0" style={{background:"rgba(7,7,15,0.85)",backdropFilter:"blur(16px)",borderBottom:"1px solid var(--color-border-subtle)"}}><h1 className="text-base font-semibold mr-auto">{PAGE_TITLES[pathname]??"Dashboard"}</h1><span className="hidden md:block text-xs font-mono" style={{color:"var(--color-text-muted)"}}>{clock}</span><span role="status" className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg" style={{color,background:`${color}18`}}><ActivityIcon size={15}/>{online===null?"Connecting":online?"Monitoring API online":"Monitoring API offline"}</span></header>;
}
