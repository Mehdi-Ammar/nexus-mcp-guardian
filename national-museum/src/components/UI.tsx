// Interface : panneau « Ascenseur du temps », frise, modale, guide, salle secrète, mode liste.
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { museum, useMuseum } from '../store'
import { CAT, PROJECTION_LABEL } from '../types'
import { themeOf } from '../themes'

const speak = (t: string) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; speechSynthesis.speak(u) }

export function ElevatorPanel() {
  const { floorIdx, goFloor, goYear, paused, setPaused, year } = useMuseum()
  return <aside className="glass p-3 w-60 text-sm" aria-label="Ascenseur du temps">
    <h2 className="font-semibold">Ascenseur du temps</h2>
    <div className="text-3xl font-light text-brass-500" aria-live="polite">{year}</div>
    <ul className="mt-2 space-y-1">{museum.floors.map((f, i) => <li key={f.id}>
      <button onClick={() => { goFloor(i); goYear(f.from) }} aria-current={i === floorIdx}
        className={`w-full text-left px-2 py-1 rounded ${i === floorIdx ? 'bg-brass-500 text-white' : 'hover:bg-brass-50'}`}>{f.label}</button></li>)}</ul>
    <ul className="mt-3 space-y-0.5 text-xs" aria-label="Les quatre vitrines de chaque chambre">{(Object.keys(CAT) as (keyof typeof CAT)[]).map(k =>
      <li key={k} className="flex items-center gap-2"><span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: CAT[k].color }} />{CAT[k].icon} {CAT[k].label}</li>)}</ul>
    <button onClick={() => setPaused(!paused)} className="mt-2 text-xs underline">{paused ? '▶ Reprendre l\'oubli' : '⏸ Pause de l\'oubli'}</button>
  </aside>
}

export function Timeline() {
  const { states, year, goYear } = useMuseum()
  const years = museum.floors.flatMap(f => f.rooms.map(r => r.year)).sort((a, b) => a - b)
  return <nav className="glass px-3 py-2 overflow-x-auto flex gap-1" aria-label="Frise chronologique">
    {years.map(y => <button key={y} onClick={() => goYear(y)} aria-label={states[y] === 'locked' ? `${y} oubliée` : String(y)}
      className={`text-[10px] px-1.5 py-1 rounded whitespace-nowrap ${y === year ? 'bg-brass-500 text-white' : states[y] === 'fading' ? 'opacity-50' : ''}`}>
      {states[y] === 'locked' ? '▒▒▒▒' : y}</button>)}</nav>
}

export function ItemModal() {
  const { openItem: it, setOpenItem, year } = useMuseum()
  return <AnimatePresence>{it && <motion.div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setOpenItem(null)}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <motion.div role="dialog" aria-modal="true" aria-label={it.title} onClick={e => e.stopPropagation()} className="glass p-5 w-[min(92vw,420px)]"
      initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}>
      <h3 className="text-lg font-semibold">{it.title}</h3>
      <p className="text-xs opacity-70">{year} · {CAT[it.category].icon} {CAT[it.category].label}</p>
      <div className="h-36 my-3 rounded-xl" style={{ background: `radial-gradient(circle at 50% 40%, ${CAT[it.category].color}, #1b1713)` }} aria-hidden />
      <p className="text-sm">{it.description}</p>
      <div className="flex justify-between mt-4 text-sm">
        <button onClick={() => speak(`${it.title}. ${it.description}`)}>🔊 Écouter</button>
        <button onClick={() => setOpenItem(null)} className="px-3 py-1 rounded bg-brass-500 text-white">Découvrir</button></div>
    </motion.div></motion.div>}</AnimatePresence>
}

// Guide : API IA optionnelle (VITE_AI_URL), sinon réponse locale + souvenirs « flous ».
export function Guide() {
  const { states } = useMuseum(); const [q, setQ] = useState(''); const [a, setA] = useState('Bienvenue… je viens de 2046. Je crois.')
  const ask = async () => {
    const url = import.meta.env.VITE_AI_URL as string | undefined
    if (url) try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q }) }); setA((await r.json()).answer); return } catch { /* fallback */ }
    const hit = museum.floors.flatMap(f => f.rooms).flatMap(r => r.items.map(i => ({ ...i, y: r.year })))
      .find(i => q.toLowerCase().split(/\s+/).some(w => w.length > 3 && i.title.toLowerCase().includes(w)))
    const forgot = hit && states[hit.y] !== 'active'
    setA(!hit ? 'Attends… je l\'avais pourtant en tête…' : forgot ? `Je crois que c'était « ${hit.title.slice(0, 8)}… » enfin je crois…` : `${hit.y} : ${hit.title}.`)
  }
  return <div className="glass p-3 w-72 text-sm"><p aria-live="polite">🧑‍🚀 {a}</p>
    <div className="flex gap-1 mt-2"><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && ask()}
      placeholder="Posez votre question" aria-label="Posez votre question" className="flex-1 px-2 py-1 rounded border bg-transparent" />
      <button onClick={ask} className="px-2 rounded bg-brass-500 text-white">OK</button></div></div>
}

export function SecretRoom() {
  const { secret, setSecret } = useMuseum(); const [i, setI] = useState(0); const [msg, setMsg] = useState('')
  const quiz = museum.secret.quiz, cur = quiz[i % quiz.length]
  return <AnimatePresence>{secret && <motion.div className="fixed inset-0 z-30 grid place-items-center bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <div role="dialog" aria-label={museum.secret.title} className="glass p-5 w-[min(92vw,440px)]">
      <h3 className="font-semibold">🌀 {museum.secret.title} — Vrai ou Faux</h3><p className="my-3">{cur.q}</p>
      <div className="flex gap-2">{[true, false].map(v => <button key={String(v)} className="px-3 py-1 rounded bg-brass-500 text-white"
        onClick={() => { setMsg(cur.why); setI(i + 1) }}>{v ? 'Vrai' : 'Faux'}</button>)}
        <button className="ml-auto underline" onClick={() => { setSecret(false); setMsg('') }}>Fermer</button></div>
      <p className="mt-3 text-sm" aria-live="polite">{msg}</p></div></motion.div>}</AnimatePresence>
}

export function SimpleList() { // version accessible sans 3D : toutes les fiches, lisibles au clavier et au lecteur d'écran
  const { states } = useMuseum()
  return <main className="p-6 max-w-3xl mx-auto overflow-auto h-full"><h1 className="text-2xl mb-1">Mémoires 2046 — version liste</h1>
    <p className="text-sm opacity-75 mb-4">2006–2026 : faits vérifiés et sourcés. 2027–2045 : projections prospectives, non confirmées. 2046 : fiction du musée.</p>
    {museum.floors.map(f => <section key={f.id}><h2 className="text-lg mt-4 font-semibold">{f.label}</h2>
      {f.rooms.map(r => <details key={r.year} className="my-1"><summary className="cursor-pointer">{states[r.year] === 'locked' ? '▒▒▒▒ Souvenir effacé...' : `${r.year} — ${r.theme}`}{r.future ? ' · projection' : ''}</summary>
        {states[r.year] !== 'locked' && <div className="pl-4 py-1 text-sm">
          {r.future && <p className="font-bold text-xs my-1 px-2 py-1 rounded inline-block" style={{ background: '#f2c200' }}>⚠ {PROJECTION_LABEL}</p>}
          <p className="italic">{r.tagline}</p><p className="mt-1">{r.intro}</p>
          {r.events.length > 0 && <ul className="mt-1 list-disc pl-5">{r.events.map(e => <li key={e.text}>{e.date} — {e.text}</li>)}</ul>}
          {r.items.map(i => <details key={i.id} className="mt-2 border-l-4 pl-2" style={{ borderColor: CAT[i.category].color }}>
            <summary className="cursor-pointer">{CAT[i.category].icon} <b>{CAT[i.category].label} : {i.title}</b> — {i.date}</summary>
            <p className="mt-1">{i.description}</p>
            <h4 className="font-semibold mt-1">{i.future ? 'Scénario' : 'Description historique'}</h4><p>{i.history}</p>
            <h4 className="font-semibold mt-1">{i.future ? 'Pourquoi c’est envisageable' : 'Contexte scientifique'}</h4><p>{i.context}</p>
            {i.future && <><h4 className="font-semibold mt-1">Technologies actuelles</h4><ul className="list-disc pl-5">{i.future.enablers.map(x => <li key={x}>{x}</li>)}</ul>
              <h4 className="font-semibold mt-1">Difficultés</h4><ul className="list-disc pl-5">{i.future.challenges.map(x => <li key={x}>{x}</li>)}</ul>
              <p className="mt-1"><b>Faisabilité : {i.future.feasibility.label}.</b> {i.future.feasibility.text}</p></>}
            <h4 className="font-semibold mt-1">Importance</h4><p>{i.importance}</p>
            <p className="mt-1"><b>Acteurs :</b> {i.actors.join(', ')}</p>
            {i.facts.length > 0 && <ul className="list-disc pl-5 mt-1">{i.facts.map(x => <li key={x}>{x}</li>)}</ul>}
            {i.source && <p className="mt-1">Source : <a className="underline" href={i.source.url} target="_blank" rel="noopener noreferrer">{i.source.label}</a></p>}
          </details>)}</div>}</details>)}</section>)}</main>
}
