// Une vitrine de musée interactive. Chaque catégorie a sa propre identité :
//  🔧 Invention  : socle octogonal en noyer et laiton, roue dentée, cloche de verre carrée, lumière ambrée, plan « blueprint » au sol.
//  🔬 Découverte : colonne de laboratoire laquée, cloche de verre bombée, anneau de balayage, lumière froide bleue.
//  💡 Innovation : socle en gradins à filets lumineux, prisme hexagonal, particules en orbite, lumière verte.
//  🧭 Aventure   : bloc de roche brute, rose des vents, fanion, objet exposé à l'air libre, lumière orangée.
// Survol (visée) : l'objet s'élève, tourne plus vite, la lumière s'intensifie. Clic : la cloche se soulève, l'objet monte,
// une onde lumineuse se propage et la fiche détaillée s'ouvre.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useMuseum } from '../store'
import { CAT, type Item } from '../types'
import { canvasTex, cardTex, wrap } from '../tex'
import { Hot, type Mats } from './RoomTheme'
import { Artefact } from './Artefacts'
import { W, WALL_H, pos } from '../world'

const TAU = Math.PI * 2, OBJ_Y = 1.33
const FONT = 'Inter, system-ui, sans-serif'
const additive = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })

/* ---------- textures partagées ---------- */
const TEX = new Map<string, THREE.Texture>()
const cached = (k: string, f: () => THREE.Texture) => { let t = TEX.get(k); if (!t) { t = f(); TEX.set(k, t) } return t }
// Plaque inclinée devant le socle : icône, catégorie, titre, courte description, date.
const plaque = (it: Item, future: boolean, fiction: boolean) => cached(`pl-${it.id}`, () => canvasTex(640, 400, c => {
  const k = CAT[it.category]
  c.fillStyle = '#16171c'; c.fillRect(0, 0, 640, 400); c.fillStyle = k.color; c.fillRect(0, 0, 640, 64)
  c.fillStyle = '#ffffff'; c.font = `600 34px ${FONT}`; c.textAlign = 'left'; c.fillText(`${k.icon}  ${k.label.toUpperCase()}`, 24, 45)
  c.textAlign = 'right'; c.font = `500 24px ${FONT}`; c.fillText(it.id.slice(0, 4), 616, 44); c.textAlign = 'left'
  c.fillStyle = '#ffffff'; let fs = 40; c.font = `700 ${fs}px ${FONT}`
  let lines = wrap(c, it.title, 590); while (lines.length > 2 && fs > 26) { fs -= 3; c.font = `700 ${fs}px ${FONT}`; lines = wrap(c, it.title, 590) }
  let y = 116; lines.slice(0, 2).forEach(l => { c.fillText(l, 24, y); y += fs + 6 })
  c.fillStyle = '#c9ccd6'; c.font = `400 25px ${FONT}`; y += 6; wrap(c, it.description, 590).slice(0, 3).forEach(l => { c.fillText(l, 24, y); y += 33 })
  c.fillStyle = k.light; c.font = `500 22px ${FONT}`; c.fillText(it.date.length > 48 ? it.date.slice(0, 47) + '…' : it.date, 24, 384)
  if (future || fiction) { c.save(); c.translate(640, 400); c.rotate(-0.42); c.fillStyle = fiction ? '#8a7a55' : '#d9a400'; c.fillRect(-260, -96, 520, 40)
    c.fillStyle = '#16171c'; c.font = `800 22px ${FONT}`; c.textAlign = 'center'; c.fillText(fiction ? 'FICTION DU MUSÉE' : 'PROJECTION · NON CONFIRMÉ', 0, -68); c.restore() }
}))
const blueprint = () => cached('blueprint', () => { const t = canvasTex(256, 256, c => {
  c.fillStyle = '#0f2d55'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(160,205,255,.45)'; c.lineWidth = 1
  for (let i = 0; i <= 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke() }
  c.strokeStyle = 'rgba(200,230,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(128, 128, 90, 0, TAU); c.stroke(); c.strokeRect(58, 58, 140, 140)
  c.beginPath(); c.moveTo(20, 128); c.lineTo(236, 128); c.moveTo(128, 20); c.lineTo(128, 236); c.stroke() }); return t })
const rose = (col: string) => cached(`rose-${col}`, () => canvasTex(256, 256, c => {
  c.fillStyle = '#e9dcc0'; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.strokeStyle = '#6b5530'; c.lineWidth = 3; c.stroke()
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 4 ? (i % 2 ? 60 : 85) : 118; c.fillStyle = i % 4 ? '#8b7550' : col
    c.beginPath(); c.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); c.lineTo(128 + Math.cos(a + 0.2) * 18, 128 + Math.sin(a + 0.2) * 18); c.lineTo(128 + Math.cos(a - 0.2) * 18, 128 + Math.sin(a - 0.2) * 18); c.fill() }
  c.fillStyle = '#3b2a14'; c.font = `700 28px ${FONT}`; c.textAlign = 'center'; c.fillText('N', 128, 30) }))

/* ---------- géométries partagées ---------- */
const G = {
  box: new THREE.BoxGeometry(0.74, 0.66, 0.74), boxEdges: new THREE.EdgesGeometry(new THREE.BoxGeometry(0.74, 0.66, 0.74)),
  bell: new THREE.CylinderGeometry(0.34, 0.34, 0.5, 40, 1, true), dome: new THREE.SphereGeometry(0.34, 40, 16, 0, TAU, 0, Math.PI / 2),
  hex: new THREE.CylinderGeometry(0.38, 0.38, 0.66, 6, 1, true), hexEdges: new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.38, 0.38, 0.66, 6)),
  beam: new THREE.CylinderGeometry(0.05, 0.42, 1, 32, 1, true), burst: new THREE.TorusGeometry(0.4, 0.015, 8, 64),
  rock: (() => { const g = new THREE.DodecahedronGeometry(0.5, 1), p = g.attributes.position; let s = 3
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
    for (let i = 0; i < p.count; i++) { const k = 0.9 + r() * 0.16; p.setXYZ(i, p.getX(i) * k * 0.86, Math.min(p.getY(i), 0.38) * 1.12, p.getZ(i) * k * 0.86) }
    g.computeVertexNormals(); return g })(),
}
const MAT = {
  walnut: new THREE.MeshStandardMaterial({ color: '#4a3426', roughness: 0.55, metalness: 0.1 }), brass: new THREE.MeshStandardMaterial({ color: '#c39a52', roughness: 0.28, metalness: 0.9 }),
  lacquer: new THREE.MeshStandardMaterial({ color: '#e7edf3', roughness: 0.25, metalness: 0.15 }), chrome: new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: 0.18, metalness: 0.95 }),
  graphite: new THREE.MeshStandardMaterial({ color: '#23262d', roughness: 0.35, metalness: 0.5 }), stone: new THREE.MeshStandardMaterial({ color: '#7c6f62', roughness: 0.95, metalness: 0, flatShading: true }),
  locked: new THREE.MeshStandardMaterial({ color: '#6d6962', roughness: 0.6, transparent: true, opacity: 0.8 }),
}

type Props = { item: Item; a: number; r: number; k: number; fi: number; locked: boolean; faded: boolean; mats: Mats; seen: boolean; future: boolean; fiction: boolean }
export function Vitrine({ item, a, r, k, fi, locked, faded, seen, future, fiction }: Props) {
  const { openItem, setOpenItem } = useMuseum()
  const cat = CAT[item.category], col = cat.color, light = cat.light, open = openItem?.id === item.id, kind = item.category
  const obj = useRef<THREE.Group>(null), spin = useRef<THREE.Group>(null), lid = useRef<THREE.Group>(null), fx = useRef<THREE.Group>(null), burst = useRef<THREE.Mesh>(null), ring = useRef<THREE.Mesh>(null)
  const st = useMemo(() => ({ h: 0, o: 0, b: 1 }), [])
  const m = useMemo(() => ({ glass: new THREE.MeshPhysicalMaterial({ color: '#dbeaf0', transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, depthWrite: false, side: THREE.DoubleSide }),
    beam: additive(light, 0.1), lamp: new THREE.MeshBasicMaterial({ color: light, toneMapped: false }), glow: new THREE.MeshStandardMaterial({ color: '#111', emissive: light, emissiveIntensity: 1.2, toneMapped: false }),
    edge: new THREE.LineBasicMaterial({ color: light, transparent: true, opacity: 0.8 }), burst: additive(light, 0) }), [light])
  const card = useMemo(() => open ? cardTex(cat.icon, cat.label, Number(item.id.slice(0, 4)), item.title, item.description, col, item.date, future) : null, [open])
  const pl = seen && !locked ? plaque(item, future, fiction) : null

  useFrame(({ clock }, d) => {
    const dt = Math.min(d, 0.05), t = clock.elapsedTime, hot = W.aimId === item.id
    st.h = THREE.MathUtils.damp(st.h, hot ? 1 : 0, 7, dt); st.o = THREE.MathUtils.damp(st.o, open ? 1 : 0, 5, dt)
    const { h, o } = st
    if (obj.current) { obj.current.position.y = OBJ_Y + 0.06 * h + 0.2 * o + 0.015 * Math.sin(t * 1.4 + k); obj.current.scale.setScalar(1 + 0.18 * h + 0.22 * o) }
    if (spin.current) spin.current.rotation.y += dt * (0.45 + 1.6 * h + 0.6 * o)
    if (lid.current) { lid.current.position.y = 0.55 * o; m.glass.opacity = locked ? 0.75 : 0.16 * (1 - 0.7 * o) }
    m.beam.opacity = locked ? 0 : 0.07 + 0.14 * h + 0.22 * o; m.glow.emissiveIntensity = 0.9 + 1.6 * h + 1.4 * o; m.edge.opacity = 0.55 + 0.45 * Math.max(h, o)
    // animations propres à chaque catégorie
    const g = fx.current
    if (g) {
      if (kind === 'invention') g.rotation.y += dt * (0.3 + 2.4 * h + 1.2 * o)
      else if (kind === 'innovation') g.rotation.y += dt * (0.8 + 3 * h + 2 * o)
      else g.rotation.y = hot || open ? g.rotation.y + dt * 6 : THREE.MathUtils.damp(g.rotation.y, Math.round(g.rotation.y / TAU) * TAU, 2, dt)
    }
    if (ring.current) ring.current.position.y = 1.0 + 0.62 * (0.5 + 0.5 * Math.sin(t * (0.9 + 2.5 * h))) + 0.55 * o
    // onde lumineuse à l'ouverture
    if (open && st.b >= 1 && o < 0.2) st.b = 0
    if (burst.current) { st.b = Math.min(1.2, st.b + dt * 1.1); const b = Math.min(1, st.b); burst.current.scale.setScalar(0.6 + b * 2.4); m.burst.opacity = b < 1 ? (1 - b) * 0.9 : 0 }
  })

  const label = `${cat.icon} ${cat.label} — ${item.title} (${item.date})`
  return <group position={pos(a, r, 0)} rotation={[0, a - Math.PI / 2, 0]}>
    {/* ---- socle ---- */}
    {kind === 'invention' && <>
      <mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.05, 1.05]} /><meshBasicMaterial map={blueprint()} transparent opacity={0.85} /></mesh>
      <mesh position={[0, 0.45, 0]} material={MAT.walnut}><cylinderGeometry args={[0.38, 0.42, 0.9, 8]} /></mesh>
      <mesh position={[0, 0.06, 0]} material={MAT.brass}><cylinderGeometry args={[0.44, 0.45, 0.06, 8]} /></mesh>
      <mesh position={[0, 0.93, 0]} material={MAT.brass}><cylinderGeometry args={[0.43, 0.4, 0.06, 8]} /></mesh>
      <group ref={fx} position={[0, 0.72, 0]}><mesh rotation={[Math.PI / 2, 0, 0]} material={MAT.brass}><torusGeometry args={[0.415, 0.022, 8, 48]} /></mesh>
        {Array.from({ length: 18 }, (_, i) => <mesh key={i} position={[Math.cos(i * TAU / 18) * 0.44, 0, Math.sin(i * TAU / 18) * 0.44]} rotation={[0, -i * TAU / 18, 0]} material={MAT.brass}><boxGeometry args={[0.04, 0.05, 0.05]} /></mesh>)}</group>
    </>}
    {kind === 'decouverte' && <>
      <mesh position={[0, 0.45, 0]} material={MAT.lacquer}><cylinderGeometry args={[0.33, 0.37, 0.9, 40]} /></mesh>
      <mesh position={[0, 0.93, 0]} material={MAT.chrome}><cylinderGeometry args={[0.38, 0.38, 0.06, 40]} /></mesh>
      {[0.2, 0.55].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glow}><torusGeometry args={[0.36 - y * 0.03, 0.01, 8, 48]} /></mesh>)}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.beam}><ringGeometry args={[0.45, 0.62, 48]} /></mesh>
    </>}
    {kind === 'innovation' && <>
      {[[0.84, 0.3, 0.15], [0.7, 0.3, 0.45], [0.56, 0.3, 0.75]].map(([w, h, y], i) => <group key={i}>
        <mesh position={[0, y, 0]} material={MAT.graphite}><boxGeometry args={[w, h, w]} /></mesh>
        <mesh position={[0, y + h / 2, 0]} material={m.glow}><boxGeometry args={[w + 0.01, 0.015, w + 0.01]} /></mesh></group>)}
      <mesh position={[0, 0.93, 0]} material={MAT.chrome}><cylinderGeometry args={[0.38, 0.38, 0.04, 6]} /></mesh>
    </>}
    {kind === 'aventure' && <>
      <mesh position={[0, 0.42, 0]} geometry={G.rock} material={MAT.stone} />
      <mesh position={[0, 0.865, 0]} material={MAT.brass}><cylinderGeometry args={[0.37, 0.37, 0.03, 40]} /></mesh>
      <mesh position={[0, 0.882, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.35, 40]} /><meshBasicMaterial map={rose(col)} /></mesh>
      <group position={[0.3, 0.88, -0.25]}><mesh position={[0, 0.5, 0]} material={MAT.brass}><cylinderGeometry args={[0.008, 0.008, 1, 8]} /></mesh>
        <mesh position={[0.11, 0.9, 0]}><planeGeometry args={[0.22, 0.14]} /><meshStandardMaterial color={col} side={THREE.DoubleSide} emissive={col} emissiveIntensity={0.3} /></mesh></group>
      <group ref={fx} position={[0, 0.9, 0]}><mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0.01, 0]}><coneGeometry args={[0.025, 0.5, 4]} /><meshStandardMaterial color={col} metalness={0.6} roughness={0.3} /></mesh></group>
      {Array.from({ length: 4 }, (_, i) => { const an = i * TAU / 4 + Math.PI / 4; return <mesh key={i} position={[Math.cos(an) * 0.4, 1.2, Math.sin(an) * 0.4]} material={m.glow}><cylinderGeometry args={[0.008, 0.008, 0.6, 6]} /></mesh> })}
    </>}

    {/* ---- plaque ---- */}
    {pl && <mesh position={[0, 0.6, kind === 'aventure' ? 0.46 : 0.43]} rotation={[-0.32, 0, 0]}><planeGeometry args={[0.62, 0.39]} /><meshBasicMaterial map={pl} toneMapped={false} /></mesh>}
    {locked && <mesh position={[0, 0.6, 0.43]} rotation={[-0.32, 0, 0]}><planeGeometry args={[0.62, 0.39]} /><meshBasicMaterial color="#3d3a35" /></mesh>}

    {/* ---- cloche / présentoir (se soulève à l'ouverture) ---- */}
    <group ref={lid}>
      {kind === 'invention' && <><mesh position={[0, OBJ_Y, 0]} geometry={G.box} material={locked ? MAT.locked : m.glass} />
        <lineSegments position={[0, OBJ_Y, 0]} geometry={G.boxEdges}><lineBasicMaterial color="#c39a52" /></lineSegments>
        <mesh position={[0, 1.68, 0]} material={MAT.brass}><boxGeometry args={[0.78, 0.04, 0.78]} /></mesh></>}
      {kind === 'decouverte' && <><mesh position={[0, 1.2, 0]} geometry={G.bell} material={locked ? MAT.locked : m.glass} />
        <mesh position={[0, 1.45, 0]} geometry={G.dome} material={locked ? MAT.locked : m.glass} /><mesh position={[0, 1.81, 0]} material={MAT.chrome}><sphereGeometry args={[0.03, 12, 8]} /></mesh></>}
      {kind === 'innovation' && <><mesh position={[0, OBJ_Y, 0]} geometry={G.hex} material={locked ? MAT.locked : m.glass} />
        <lineSegments position={[0, OBJ_Y, 0]} geometry={G.hexEdges} material={m.edge} /></>}
      {kind === 'aventure' && locked && <mesh position={[0, OBJ_Y, 0]} material={MAT.locked}><cylinderGeometry args={[0.36, 0.36, 0.66, 24]} /></mesh>}
    </group>
    {kind === 'decouverte' && !locked && <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]} position={[0, 1.2, 0]} material={m.glow}><torusGeometry args={[0.36, 0.008, 8, 48]} /></mesh>}
    {kind === 'innovation' && !locked && <group ref={fx} position={[0, OBJ_Y, 0]}>{Array.from({ length: 6 }, (_, i) =>
      <mesh key={i} position={[Math.cos(i * TAU / 6) * 0.3, Math.sin(i * 1.7) * 0.18, Math.sin(i * TAU / 6) * 0.3]} material={m.glow}><sphereGeometry args={[0.018, 8, 6]} /></mesh>)}</group>}
    {kind === 'aventure' && !locked && <mesh position={[0, 1.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glow}><torusGeometry args={[0.4, 0.006, 6, 48]} /></mesh>}

    {/* ---- lumière : suspension, cône lumineux et onde d'ouverture ---- */}
    <mesh position={[0, (WALL_H + 2.25) / 2, 0]} material={MAT.graphite}><cylinderGeometry args={[0.006, 0.006, WALL_H - 2.25, 6]} /></mesh>
    <mesh position={[0, 2.25, 0]} material={kind === 'invention' ? MAT.brass : kind === 'decouverte' ? MAT.chrome : MAT.graphite}><cylinderGeometry args={[0.05, 0.13, 0.1, 24, 1, true]} /></mesh>
    <mesh position={[0, 2.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={locked ? MAT.locked : m.lamp}><circleGeometry args={[0.12, 24]} /></mesh>
    {!locked && <mesh position={[0, 1.7, 0]} scale={[1, 1, 1]} geometry={G.beam} material={m.beam} />}
    <mesh ref={burst} position={[0, OBJ_Y, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={G.burst} material={m.burst} />

    {/* ---- objet exposé ---- */}
    {!locked && <group ref={obj} position={[0, OBJ_Y, 0]}><group ref={spin}><Artefact kind={item.object} color={col} light={light} faded={faded} /></group></group>}

    {/* ---- interaction ---- */}
    {!locked && <Hot id={item.id} floor={fi} args={[0.9, 2, 0.9]} position={[0, 1, 0]} label={label}
      can={() => W.floor === fi && W.room === k} use={() => setOpenItem(open ? null : item)} />}
    {open && card && <mesh position={[0, 2.62, 0.5]} rotation={[-0.15, 0, 0]}><planeGeometry args={[1.5, 0.94]} /><meshBasicMaterial map={card} toneMapped={false} /></mesh>}
  </group>
}
