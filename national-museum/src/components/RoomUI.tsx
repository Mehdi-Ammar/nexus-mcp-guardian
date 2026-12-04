// Interface de visite : panneau de la chambre (thème, époque, vitrines), choix des portes dans le hall
// et fiche détaillée d'une vitrine. Tout est aussi utilisable au clavier (X, B/N, 1 à 4) ou au clic.
import { AnimatePresence, motion } from 'framer-motion'
import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useState, type ReactNode } from 'react'
import type * as THREE from 'three'
import { museum, useMuseum, YEAR_MAX, YEAR_MIN } from '../store'
import { CAT, PROJECTION_LABEL, type Item, type Room } from '../types'
import { STYLE_LABEL, themeOf } from '../themes'
import { Artefact } from './Artefacts'

const ink = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#1a1814' : '#ffffff' }
const speak = (t: string) => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; speechSynthesis.speak(u) }
const Key = ({ k }: { k: string }) => <kbd className="px-1.5 rounded border border-black/20 text-[11px] bg-white/60">{k}</kbd>
export const roomOf = (y: number): Room => museum.floors.flatMap(f => f.rooms).find(r => r.year === y)!

// Bandeau obligatoire sur tout contenu prospectif.
export const FutureBanner = ({ small = false }: { small?: boolean }) =>
  <div role="note" className={`font-extrabold tracking-wide text-center ${small ? 'text-[10px] px-2 py-1' : 'text-[11px] px-3 py-1.5'} rounded`}
    style={{ background: 'repeating-linear-gradient(135deg,#f2c200 0 14px,#e2b200 14px 28px)', color: '#1a1814' }}>⚠ {PROJECTION_LABEL}</div>
const FictionBanner = () => <div role="note" className="text-[11px] font-bold text-center px-3 py-1.5 rounded" style={{ background: '#8a7a55', color: '#fff' }}>FICTION DU MUSÉE — LE RÉCIT DU VOYAGEUR DE 2046</div>

export function RoomPanel() {
  const { roomYear, moving, started, floorIdx, openItem, setOpenItem, warpTo, states } = useMuseum()
  const [more, setMore] = useState(true)
  const year = roomYear
  const room = year ? museum.floors[floorIdx].rooms.find(r => r.year === year) : null
  const th = year ? themeOf(year) : null
  return <AnimatePresence mode="wait">
    {started && !moving && room && th && <motion.aside key={year} aria-label={`Chambre ${year}`} className="absolute left-3 top-14 z-20 pointer-events-auto glass w-[min(20rem,46vw)] max-h-[calc(100%-7rem)] overflow-y-auto"
      initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
      <div className="px-3 pt-2 pb-2.5" style={{ background: th.color, color: ink(th.color) }}>
        <div className="flex items-baseline gap-2"><div className="text-4xl font-semibold leading-none tracking-tight">{th.year}</div>
          <div className="text-[10px] uppercase tracking-widest opacity-80">{room.future ? 'Futur imaginé' : room.fiction ? 'Hall du récit' : 'Faits vérifiés'}</div></div>
        <div className="mt-1 text-[11px] uppercase tracking-wider opacity-75">Thématique</div>
        <div className="font-semibold leading-tight">{room.theme}</div>
        <div className="text-xs opacity-90 mt-0.5 italic">{room.tagline}</div>
      </div>
      {room.future && <div className="px-3 pt-2"><FutureBanner small /></div>}
      {room.fiction && <div className="px-3 pt-2"><FictionBanner /></div>}
      <div className="px-3 py-2 text-xs">
        <button onClick={() => setMore(!more)} aria-expanded={more} className="font-semibold underline-offset-2 hover:underline">{more ? '▾' : '▸'} L'époque</button>
        {more && <p className="mt-1 leading-relaxed">{room.intro}</p>}
        {more && room.events.length > 0 && <div className="mt-2"><div className="font-semibold">Ailleurs dans le monde</div>
          <ul className="mt-0.5 space-y-0.5">{room.events.map(e => <li key={e.text} className="leading-snug"><span className="opacity-70">{e.date} —</span> {e.text}</li>)}</ul></div>}
        <div className="mt-2 opacity-70">{STYLE_LABEL[th.style]} · {room.tech}</div>
        <ul className="mt-2 space-y-1" aria-label="Les quatre vitrines">
          {room.items.map((it, i) => { const c = CAT[it.category], on = openItem?.id === it.id
            return <li key={it.id}><button onClick={() => setOpenItem(on ? null : it)} aria-pressed={on}
              className={`w-full flex items-center gap-2 text-left rounded-lg px-1.5 py-1 border transition-colors ${on ? 'bg-white/85' : 'hover:bg-white/55'}`} style={{ borderColor: on ? c.color : 'transparent' }}>
              <span className="grid place-items-center w-7 h-7 rounded-md text-sm shrink-0 text-white" style={{ background: c.color }} aria-hidden>{c.icon}</span>
              <span className="leading-tight"><span className="block text-[10px] uppercase tracking-wider" style={{ color: c.color }}>{i + 1} · {c.label}</span>{it.title}</span></button></li> })}
        </ul>
        <div className="mt-2 flex items-center gap-1">
          <button onClick={() => warpTo(year! - 1)} disabled={year! <= YEAR_MIN} className="px-2 py-1 rounded border disabled:opacity-40" aria-label={`Année précédente, ${year! - 1}`}>← {year! - 1}</button>
          <button onClick={() => warpTo(year! + 1)} disabled={year! >= YEAR_MAX} className="px-2 py-1 rounded border disabled:opacity-40" aria-label={`Année suivante, ${year! + 1}`}>{year! + 1} →</button>
          <button onClick={() => warpTo(year!, 'out')} className="ml-auto px-2.5 py-1 rounded text-white font-medium" style={{ background: '#5e4524' }}>Sortir</button>
        </div>
        {states[year!] === 'fading' && <p className="mt-2 opacity-70">Ce souvenir commence à s'estomper.</p>}
        <p className="mt-2 opacity-60 leading-relaxed"><Key k="X" /> sortir · <Key k="B" /> <Key k="N" /> année · <Key k="1" />–<Key k="4" /> vitrines</p>
      </div>
    </motion.aside>}
  </AnimatePresence>
}

// Dans le hall : les portes de l'étage, pour entrer directement dans la chambre de son choix.
export function HallDoors() {
  const { roomYear, moving, started, floorIdx, states, warpTo } = useMuseum()
  const f = museum.floors[floorIdx]
  if (!started || moving || roomYear || f.rooms.length < 2) return null
  const fut = f.rooms.some(r => r.future)
  return <nav aria-label="Portes de l'étage" className="absolute left-1/2 -translate-x-1/2 top-14 z-20 pointer-events-auto glass px-2 py-2 max-w-[96vw]">
    {fut && <div className="mb-1.5"><FutureBanner small /></div>}
    <div className="flex gap-1.5 overflow-x-auto">{f.rooms.map(r => { const th = themeOf(r.year), lock = states[r.year] === 'locked'
      return <button key={r.year} onClick={() => warpTo(r.year)} title={lock ? 'Souvenir effacé : cliquer pour tenter de s’en souvenir' : th.tag}
        className="rounded-lg px-2.5 py-1.5 text-left min-w-[6rem] border-2" style={{ background: lock ? '#6d6962' : th.color, color: lock ? '#ddd' : ink(th.color), borderColor: th.accent }}>
        <div className="text-lg font-semibold leading-none">{lock ? '▒▒▒▒' : r.year}</div>
        <div className="text-[11px] leading-tight mt-0.5">{lock ? 'Effacé' : th.name}</div></button> })}</div>
  </nav>
}

/* ---------- fiche détaillée ---------- */
const Sec = ({ t, children, c }: { t: string; children: ReactNode; c: string }) => <section className="mt-3">
  <h4 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: c }}>{t}</h4><div className="text-sm leading-relaxed mt-0.5">{children}</div></section>
const List = ({ xs, mark }: { xs: string[]; mark: string }) => <ul className="space-y-0.5">{xs.map(x => <li key={x} className="flex gap-1.5"><span aria-hidden className="shrink-0">{mark}</span><span>{x}</span></li>)}</ul>

// Illustration : la maquette 3D de l'objet, en rotation, sur un fond aux motifs de sa catégorie.
function Illustration({ it, year, future }: { it: Item; year: number; future: boolean }) {
  const c = CAT[it.category], th = themeOf(year)
  return <div className="h-44 relative overflow-hidden" style={{ background: `${c.pattern}, radial-gradient(circle at 50% 55%, ${c.color}, #101114 78%)` }}>
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.15, 1.05], fov: 42 }} gl={{ antialias: true, alpha: true }} style={{ position: 'absolute', inset: 0 }} aria-hidden>
      <ambientLight intensity={0.7} /><directionalLight position={[1, 2, 2]} intensity={2.2} /><pointLight position={[0, 0.8, 0.5]} color={c.light} intensity={3} />
      <Spinner><Artefact kind={it.object} color={c.color} light={c.light} /></Spinner>
    </Canvas>
    <div className="absolute left-2 top-2 flex gap-1 items-center">
      <span className="text-xs px-2 py-0.5 rounded-full font-semibold text-white" style={{ background: c.color }}>{c.icon} {c.label}</span>
      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: th.color, color: ink(th.color) }}>{year} · {th.name}</span></div>
    {future && <div className="absolute right-2 bottom-2 text-[10px] font-extrabold px-2 py-0.5 rounded" style={{ background: '#f2c200', color: '#1a1814' }}>ILLUSTRATION D'UN SCÉNARIO</div>}
    {!future && <div className="absolute right-2 bottom-2 text-[10px] text-white/80">Maquette d'exposition</div>}
  </div>
}
function Spinner({ children }: { children: ReactNode }) {
  return <group rotation={[0.12, 0, 0]}><SpinY>{children}</SpinY></group>
}
function SpinY({ children }: { children: ReactNode }) { const g = useRef<THREE.Group>(null); useFrame((_, d) => { if (g.current) g.current.rotation.y += d * 0.6 }); return <group ref={g} scale={1.35}>{children}</group> }

function Feasibility({ level, label, text }: { level: number; label: string; text: string }) {
  const col = ['#c0392b', '#d35400', '#d4a017', '#5f8350', '#2e7d32'][level - 1]
  return <div><div className="flex items-center gap-2" role="meter" aria-valuemin={1} aria-valuemax={5} aria-valuenow={level} aria-label={`Faisabilité : ${label}`}>
    <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map(i => <span key={i} className="w-6 h-2.5 rounded-sm" style={{ background: i <= level ? col : 'rgba(0,0,0,.12)' }} />)}</div>
    <b style={{ color: col }}>{label}</b></div><p className="mt-1">{text}</p></div>
}

function Detail({ it, year }: { it: Item; year: number }) {
  const { setOpenItem } = useMuseum()
  const room = roomOf(year), i = room.items.findIndex(x => x.id === it.id), c = CAT[it.category], fut = it.future
  const read = () => speak(`${fut ? 'Projection du futur, scénario non confirmé. ' : ''}${c.label}. ${it.title}. ${it.date}. ${it.history} ${it.context} ${it.importance}`)
  return <motion.aside key={it.id} role="dialog" aria-label={it.title} className="absolute right-3 top-14 bottom-12 z-20 pointer-events-auto glass w-[min(30rem,94vw)] flex flex-col overflow-hidden"
    initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.25 }}>
    <Illustration it={it} year={year} future={!!fut} />
    <div className="flex-1 overflow-y-auto px-4 pb-4">
      {fut && <div className="mt-3"><FutureBanner /></div>}
      {room.fiction && <div className="mt-3"><FictionBanner /></div>}
      <div className="mt-3 text-[11px] font-semibold" style={{ color: c.color }}>Vitrine {i + 1} sur 4 · {c.label} — {c.def}</div>
      <h3 className="text-xl font-semibold leading-tight mt-0.5">{it.title}</h3>
      <div className="mt-1 inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: c.color }}>{fut ? '🔭' : '📅'} {it.date}</div>
      <p className="text-sm mt-2 font-medium">{it.description}</p>

      <Sec c={c.color} t={fut ? 'Le scénario imaginé' : 'Description historique'}>{it.history}</Sec>
      <Sec c={c.color} t={fut ? 'Pourquoi cela pourrait devenir possible' : 'Contexte scientifique et technologique'}>{it.context}</Sec>
      {fut && <>
        <Sec c={c.color} t="Technologies actuelles qui pourraient y mener"><List xs={fut.enablers} mark="▸" /></Sec>
        <Sec c={c.color} t="Difficultés scientifiques et techniques"><List xs={fut.challenges} mark="⚠" /></Sec>
        <Sec c={c.color} t="Faisabilité estimée"><Feasibility {...fut.feasibility} /></Sec>
      </>}
      <Sec c={c.color} t={fut ? 'Importance potentielle pour l’humanité' : 'Importance pour l’humanité'}>{it.importance}</Sec>
      {it.actors.length > 0 && <Sec c={c.color} t={fut ? 'Acteurs qui y travaillent aujourd’hui' : 'Personnes et organisations impliquées'}>
        <div className="flex flex-wrap gap-1">{it.actors.map(a => <span key={a} className="text-xs px-2 py-0.5 rounded-full bg-black/5 border border-black/10">{a}</span>)}</div></Sec>}
      {it.facts.length > 0 && <Sec c={c.color} t={fut ? 'Repères réels (situation actuelle)' : 'Le saviez-vous ?'}><List xs={it.facts} mark="✦" /></Sec>}
      {it.source && <Sec c={c.color} t={fut ? 'Pour suivre ce sujet' : 'Source'}>
        <a href={it.source.url} target="_blank" rel="noopener noreferrer" className="underline break-words">{it.source.label}</a></Sec>}
      {fut && <p className="mt-3 text-[11px] opacity-70">Ce contenu est une projection construite à partir de recherches et de programmes existants. Il ne décrit aucun événement réellement survenu.</p>}
    </div>
    <div className="flex items-center gap-1 px-3 py-2 border-t border-black/10 text-sm">
      <button onClick={read} className="px-2 py-1 rounded border">🔊 Écouter</button>
      <button onClick={() => setOpenItem(room.items[(i + 3) % 4])} className="px-2 py-1 rounded border" aria-label="Vitrine précédente">←</button>
      <button onClick={() => setOpenItem(room.items[(i + 1) % 4])} className="px-2 py-1 rounded border" aria-label="Vitrine suivante">→</button>
      <button onClick={() => { speechSynthesis.cancel(); setOpenItem(null) }} className="ml-auto px-2.5 py-1 rounded text-white" style={{ background: '#5e4524' }}>Fermer</button>
    </div>
  </motion.aside>
}
export function ItemDetail() {
  const { openItem, roomYear } = useMuseum()
  return <AnimatePresence mode="wait">{openItem && roomYear && <Detail key={openItem.id} it={openItem} year={Number(openItem.id.slice(0, 4))} />}</AnimatePresence>
}

// Fondu au noir pendant les téléportations (entrée, sortie, changement d'année).
export function Fade() {
  const { fade } = useMuseum()
  return <div aria-hidden className="absolute inset-0 z-30 bg-black pointer-events-none transition-opacity duration-300" style={{ opacity: fade ? 1 : 0 }} />
}
