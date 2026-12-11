// Habillage d'une chambre : portail d'entrée animé, sol / murs / plafond propres à l'époque,
// décor, panneaux holographiques et repères au sol pour les quatre vitrines.
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, type FC } from 'react'
import * as THREE from 'three'
import { museum, useMuseum } from '../store'
import { CAT } from '../types'
import { STYLE_LABEL, mix, themeOf, type Style, type Theme } from '../themes'
import { canvasTex, wrap } from '../tex'
import { DOOR_R, R_HALL, R_ROOM, R_RW, REG, TAU, W, WALL_H, pos, ringGeo, roomAng, vitPos } from '../world'

/* ---------- objet interactif (cible invisible), partagé avec Museum3D ---------- */
interface HotProps { id: string; label: string; floor: number | 'cab'; use: () => void; can: () => boolean
  args: [number, number, number]; position?: [number, number, number]; rotation?: [number, number, number] }
export function Hot({ id, label, floor, use, can, args, position, rotation }: HotProps) {
  const { gl } = useThree()
  return <mesh ref={(o: THREE.Mesh | null) => { if (o) REG.add(o) }} position={position} rotation={rotation}
    userData={{ id, label, floor, use, can }}
    onClick={e => { if (gl.xr.isPresenting && can()) { e.stopPropagation(); use() } }}>
    <boxGeometry args={args} /><meshBasicMaterial visible={false} /></mesh>
}

/* ---------- familles d'architecture ---------- */
interface SP { wall: string; wain: string; ceil: string; dark: string; floor: string; light: string; tint: number; rough: number; metal: number
  font: string; glow: number }
const SANS = 'Inter, system-ui, sans-serif'
const isFuture = (y: number) => y >= 2027 && y <= 2045
const SP: Record<Style, SP> = {
  retro: { wall: '#cfc6b0', wain: '#5a4a3a', ceil: '#d9d5c8', dark: '#4a463e', floor: '#2b3550', light: '#fff0c8', tint: 0.25, rough: 0.85, metal: 0.05, font: "'Courier New', monospace", glow: 1 },
  flat: { wall: '#f0efe9', wain: '#d8d6cc', ceil: '#ffffff', dark: '#3a3f4a', floor: '#f6f5f0', light: '#ffffff', tint: 0.45, rough: 0.6, metal: 0, font: SANS, glow: 0.8 },
  neural: { wall: '#14161f', wain: '#0b0c12', ceil: '#07080d', dark: '#101018', floor: '#06070b', light: '#a8c8ff', tint: 0.15, rough: 0.5, metal: 0.4, font: SANS, glow: 1.6 },
  ai: { wall: '#1b1a22', wain: '#101016', ceil: '#0e0e14', dark: '#15141c', floor: '#0b0b10', light: '#ffe9c0', tint: 0.2, rough: 0.45, metal: 0.5, font: SANS, glow: 1.4 },
  eco: { wall: '#e9e3cf', wain: '#8a6a49', ceil: '#f2efe2', dark: '#4a3a2a', floor: '#7b5a3a', light: '#fff4d6', tint: 0.3, rough: 0.8, metal: 0, font: SANS, glow: 0.9 },
  space: { wall: '#2a2d36', wain: '#16181f', ceil: '#07090f', dark: '#1b1e27', floor: '#15171d', light: '#cfe3ff', tint: 0.2, rough: 0.55, metal: 0.6, font: SANS, glow: 1.4 },
  bio: { wall: '#16342f', wain: '#0c211e', ceil: '#0b1f1c', dark: '#0d2623', floor: '#0a2724', light: '#c8ffe8', tint: 0.35, rough: 0.4, metal: 0.1, font: SANS, glow: 1.5 },
  holo: { wall: '#e9f2f7', wain: '#cfe0e8', ceil: '#f4fbff', dark: '#2a3540', floor: '#e4eef3', light: '#e8fbff', tint: 0.25, rough: 0.2, metal: 0.2, font: SANS, glow: 1.8 },
  memory: { wall: '#e8dcc0', wain: '#6b5530', ceil: '#f0e7d2', dark: '#2d2b28', floor: '#dcd5c8', light: '#ffe2b8', tint: 0.2, rough: 0.7, metal: 0.1, font: SANS, glow: 1.2 },
}

/* ---------- matériaux (un jeu par année, partagé) ---------- */
export interface Mats { th: Theme; wall: THREE.MeshStandardMaterial; wain: THREE.MeshStandardMaterial; ceil: THREE.MeshStandardMaterial
  dark: THREE.MeshStandardMaterial; trim: THREE.MeshStandardMaterial; glow: THREE.MeshStandardMaterial; glow2: THREE.MeshStandardMaterial; door: THREE.MeshStandardMaterial }
const MATS = new Map<number, Mats>()
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)
export function getMats(th: Theme): Mats {
  let m = MATS.get(th.year); if (m) return m
  const s = SP[th.style], wallC = mix(s.wall, th.color, s.tint), em = th.style === 'holo'
  m = { th,
    wall: std({ color: wallC, roughness: s.rough, metalness: s.metal, emissive: em ? mix(wallC, th.color, 0.5) : '#000', emissiveIntensity: em ? 0.25 : 0 }),
    wain: std({ color: mix(s.wain, th.color, s.tint * 0.6), roughness: s.rough, metalness: s.metal }),
    ceil: std({ color: mix(s.ceil, th.color, 0.08), roughness: 0.9 }),
    dark: std({ color: mix(s.dark, th.color, 0.18), roughness: 0.5, metalness: 0.25 }),
    trim: std({ color: th.accent, metalness: 0.85, roughness: 0.3 }),
    glow: std({ color: '#111', emissive: th.accent, emissiveIntensity: 1, roughness: 0.4 }),
    glow2: std({ color: '#111', emissive: th.color, emissiveIntensity: 1, roughness: 0.4 }),
    door: std({ color: mix(s.dark, th.color, 0.3), metalness: 0.6, roughness: 0.35 }) }
  MATS.set(th.year, m); return m
}
const GREY = std({ color: '#111', emissive: '#6d6962', emissiveIntensity: 0.5 })

/* ---------- textures (générées à la demande, mises en cache) ---------- */
const TEX = new Map<string, THREE.CanvasTexture>()
const cached = (key: string, make: () => THREE.CanvasTexture) => { let t = TEX.get(key); if (!t) { t = make(); TEX.set(key, t) } return t }
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const alpha = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }

function floorTex(th: Theme) {
  return cached(`floor-${th.year}`, () => {
    const t = canvasTex(256, 256, c => {
      const r = rng(th.year), s = th.style, col = th.color, acc = th.accent, rr = (n: number) => Math.floor(r() * n)
      c.fillStyle = SP[s].floor; c.fillRect(0, 0, 256, 256)
      if (s === 'retro') { c.strokeStyle = '#4a5a80'; c.lineWidth = 2; for (let i = 0; i <= 256; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke() }
        c.fillStyle = alpha(col, 0.85); for (let i = 0; i < 14; i++) c.fillRect(rr(8) * 32 + 8, rr(8) * 32 + 8, 16, 16) }
      else if (s === 'flat') { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#e6e4dc' : '#f6f5f0'; c.fillRect(x * 64, y * 64, 64, 64) }
        c.fillStyle = col; for (let i = 0; i < 3; i++) c.fillRect(rr(4) * 64, rr(4) * 64, 64, 64) }
      else if (s === 'neural') { c.strokeStyle = alpha(acc, 0.85); c.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke() }
        c.fillStyle = col; for (let x = 0; x <= 256; x += 64) for (let y = 0; y <= 256; y += 64) { c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill() } }
      else if (s === 'ai') { c.strokeStyle = alpha(acc, 0.55); c.lineWidth = 2; for (let i = 0; i < 18; i++) { let x = rr(16) * 16, y = rr(16) * 16; c.beginPath(); c.moveTo(x, y)
          for (let j = 0; j < 4; j++) { if (r() < 0.5) x += (rr(5) - 2) * 16; else y += (rr(5) - 2) * 16; c.lineTo(x, y) } c.stroke(); c.fillStyle = col; c.fillRect(x - 3, y - 3, 6, 6) } }
      else if (s === 'eco') { const cols = ['#7b5a3a', '#8a6a49', '#6f9a58', '#9a7a55']; for (let y = 0; y < 8; y++) { let x = -rr(60); while (x < 256) { const w = 60 + rr(60)
            c.fillStyle = cols[rr(4)]; c.fillRect(x, y * 32, w, 32); c.strokeStyle = '#3a2a1a'; c.lineWidth = 2; c.strokeRect(x, y * 32, w, 32); x += w } } }
      else if (s === 'space') { for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(200,205,215,${r() * 0.25})`; c.fillRect(rr(256), rr(256), 1 + rr(2), 1 + rr(2)) }
        c.strokeStyle = alpha(acc, 0.7); c.lineWidth = 3; c.beginPath(); c.moveTo(128, 0); c.lineTo(128, 256); c.moveTo(0, 128); c.lineTo(256, 128); c.stroke() }
      else if (s === 'bio') { for (let i = 0; i < 40; i++) { const x = rr(256), y = rr(256), rad = 12 + rr(26)
          c.strokeStyle = alpha(col, 0.5); c.lineWidth = 2; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.stroke(); c.fillStyle = alpha(acc, 0.12); c.fill() } }
      else if (s === 'holo') { c.strokeStyle = alpha(acc, 0.8); c.lineWidth = 1; for (let i = 0; i <= 256; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke() }
        c.lineWidth = 4; c.strokeStyle = col; c.strokeRect(2, 2, 252, 252) }
      else { c.strokeStyle = 'rgba(150,140,120,.5)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(rr(256), 0); c.bezierCurveTo(rr(256), 80, rr(256), 170, rr(256), 256); c.stroke() }
        c.strokeStyle = '#b08d57'; c.lineWidth = 5; c.strokeRect(0, 0, 256, 256) }
    })
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.4, 0.4); return t
  })
}

const fit = (c: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight: number, font: string) => {
  let fs = size; c.font = `${weight} ${fs}px ${font}`
  while (c.measureText(text).width > maxW && fs > 14) { fs -= 2; c.font = `${weight} ${fs}px ${font}` }
}

// Plaque d'entrée (côté hall) : grand numéro d'année, nom, phrase d'introduction.
function entranceTex(th: Theme, locked: boolean) {
  return cached(`ent-${th.year}-${locked}`, () => canvasTex(1024, 700, c => {
    const f = SP[th.style].font, col = locked ? '#6d6962' : th.color, acc = locked ? '#8a857c' : th.accent
    const g = c.createRadialGradient(512, 160, 40, 512, 260, 620); g.addColorStop(0, alpha(col, locked ? 0.15 : 0.55)); g.addColorStop(1, '#0c0d12')
    c.fillStyle = g; c.fillRect(0, 0, 1024, 700)
    c.strokeStyle = acc; c.lineWidth = 8; c.strokeRect(14, 14, 996, 672)
    c.textAlign = 'center'; c.shadowColor = col; c.shadowBlur = locked ? 0 : 36; c.fillStyle = acc
    c.font = `700 330px ${f}`; c.fillText(locked ? '▒▒▒▒' : String(th.year), 512, 330); c.shadowBlur = 0
    c.fillStyle = '#ffffff'; fit(c, locked ? 'Souvenir effacé' : th.name, 900, 74, 600, f); c.fillText(locked ? 'Souvenir effacé' : th.name, 512, 438)
    if (!locked) { c.fillStyle = '#c9ccd6'; c.font = `400 36px ${f}`; wrap(c, th.tag, 880).slice(0, 2).forEach((l, i) => c.fillText(l, 512, 520 + i * 48)) }
    else { c.fillStyle = '#9a958b'; c.font = `400 36px ${f}`; c.fillText('Appuyez sur la porte pour tenter de vous en souvenir.', 512, 530) }
    c.fillStyle = acc; c.font = `500 28px ${f}`; c.fillText(STYLE_LABEL[th.style], 512, 660)
    if (!locked && isFuture(th.year)) { c.fillStyle = '#d9a400'; c.fillRect(14, 584, 996, 46); c.fillStyle = '#16171c'; c.font = `800 26px ${SANS}`; c.fillText('PROJECTION DU FUTUR — SCÉNARIO PROSPECTIF, NON CONFIRMÉ', 512, 616) }
  }))
}

// Panneau holographique du fond : liste numérotée des quatre vitrines (de gauche à droite).
function eventsTex(th: Theme) {
  return cached(`ev-${th.year}`, () => canvasTex(1024, 430, c => {
    const f = SP[th.style].font, items = museum.floors.flatMap(x => x.rooms).find(r => r.year === th.year)!.items
    c.clearRect(0, 0, 1024, 430); c.fillStyle = 'rgba(6,12,22,.55)'; c.fillRect(0, 0, 1024, 430)
    c.strokeStyle = th.accent; c.lineWidth = 3; c.strokeRect(10, 10, 1004, 410)
    c.lineWidth = 8; for (const [x, y, dx, dy] of [[10, 10, 1, 1], [1014, 10, -1, 1], [10, 420, 1, -1], [1014, 420, -1, -1]]) { c.beginPath(); c.moveTo(x, y + dy * 36); c.lineTo(x, y); c.lineTo(x + dx * 36, y); c.stroke() }
    c.textAlign = 'left'; c.fillStyle = th.accent; c.shadowColor = th.color; c.shadowBlur = 24; c.font = `700 150px ${f}`; c.fillText(String(th.year), 44, 160); c.shadowBlur = 0
    c.fillStyle = '#ffffff'; fit(c, th.name, 330, 38, 600, f); c.fillText(th.name, 44, 214)
    c.fillStyle = '#b9bfcc'; c.font = `400 24px ${f}`; wrap(c, th.tech, 330).slice(0, 4).forEach((l, i) => c.fillText(l, 44, 262 + i * 32))
    c.fillStyle = th.accent; c.font = `600 26px ${f}`; c.fillText(isFuture(th.year) ? 'Vitrines prospectives' : 'Les quatre vitrines', 420, 62)
    items.forEach((it, i) => { const y = 92 + i * (isFuture(th.year) ? 72 : 82), cc = CAT[it.category].color
      c.fillStyle = cc; c.beginPath(); c.arc(446, y + 28, 24, 0, TAU); c.fill()
      c.fillStyle = '#10121a'; c.textAlign = 'center'; c.font = `700 28px ${f}`; c.fillText(String(i + 1), 446, y + 38)
      c.textAlign = 'left'; c.fillStyle = '#ffffff'; fit(c, it.title, 520, 36, 600, f); c.fillText(it.title, 488, y + 24)
      c.fillStyle = cc; c.font = `500 22px ${f}`; c.fillText(CAT[it.category].label, 488, y + 52) })
    if (isFuture(th.year)) { c.fillStyle = '#d9a400'; c.fillRect(10, 384, 1004, 36); c.fillStyle = '#16171c'; c.textAlign = 'center'; c.font = `800 22px ${SANS}`; c.fillText('PROJECTION DU FUTUR — SCÉNARIO PROSPECTIF, NON CONFIRMÉ', 512, 409) }
  }))
}

// Panneau au-dessus de la porte, côté chambre : technologies et rappel des commandes.
function techTex(th: Theme) {
  return cached(`tech-${th.year}`, () => canvasTex(768, 384, c => {
    const f = SP[th.style].font
    c.clearRect(0, 0, 768, 384); c.fillStyle = 'rgba(6,12,22,.6)'; c.fillRect(0, 0, 768, 384)
    c.strokeStyle = th.accent; c.lineWidth = 4; c.strokeRect(8, 8, 752, 368)
    c.textAlign = 'left'; c.fillStyle = th.accent; c.font = `600 28px ${f}`; c.fillText('Technologies de l’époque', 36, 56)
    c.fillStyle = '#ffffff'; c.font = `500 36px ${f}`; wrap(c, th.tech, 690).slice(0, 4).forEach((l, i) => c.fillText(l, 36, 120 + i * 48))
    c.fillStyle = '#9aa3b5'; c.font = `400 24px ${f}`; c.fillText('X : sortir  ·  B / N : année précédente / suivante  ·  1 à 4 : vitrines', 36, 350)
  }))
}

const numTex = (i: number) => cached(`num-${i}`, () => canvasTex(128, 128, c => {
  const it = (Object.keys(CAT) as (keyof typeof CAT)[])[i]; c.clearRect(0, 0, 128, 128); c.fillStyle = 'rgba(10,10,14,.7)'; c.beginPath(); c.arc(64, 64, 60, 0, TAU); c.fill()
  c.strokeStyle = CAT[it].color; c.lineWidth = 8; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 74px ${SANS}`; c.fillText(String(i + 1), 64, 90) }))

/* ---------- panneau courbe collé à un mur circulaire ---------- */
interface St { open: number; lit: number }
function ArcPanel({ a, r, w, y, h, map, inside, st, base = 1, flicker = 0.08, always = false }: { a: number; r: number; w: number; y: number; h: number
  map: THREE.Texture; inside: boolean; st: St; base?: number; flicker?: number; always?: boolean }) {
  const g = useMemo(() => new THREE.CylinderGeometry(r, r, h, 28, 1, true, a - w / 2 + Math.PI / 2, w), [a, r, w, h])
  const tex = useMemo(() => { if (!inside) return map; const t = map.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; t.needsUpdate = true; return t }, [map, inside])
  const m = useRef<THREE.MeshBasicMaterial>(null), o = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { // « mise en route » : le panneau se déplie quand la chambre s'allume
    if (!m.current || !o.current) return
    const b = always ? 1 : Math.min(1, Math.max(0, st.lit * 1.7 - 0.45)); o.current.visible = b > 0.01; o.current.scale.y = Math.max(0.02, b)
    m.current.opacity = base * b * (1 - flicker * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 2.3 + a * 7)))
  })
  return <mesh ref={o} geometry={g} position={[0, y, 0]}><meshBasicMaterial ref={m} map={tex} transparent depthWrite={false} toneMapped={false}
    side={inside ? THREE.BackSide : THREE.FrontSide} /></mesh>
}

/* ---------- décors (deux pièces par style) ---------- */
type DP = { color: string; accent: string }
const rot = (ref: React.RefObject<THREE.Object3D | null>, ax: 'x' | 'y' | 'z', s: number) => useFrame((_, d) => { if (ref.current) ref.current.rotation[ax] += d * s })
const Em = ({ c, i = 1 }: { c: string; i?: number }) => <meshStandardMaterial color="#111" emissive={c} emissiveIntensity={i} />
const Crt: FC<DP> = ({ color }) => { const m = useRef<THREE.MeshStandardMaterial>(null); useFrame(({ clock }) => { if (m.current) m.current.emissiveIntensity = 0.9 + 0.15 * Math.sin(clock.elapsedTime * 23) })
  return <group>{[0, 1].map(i => <group key={i} position={[0, 0.25 + i * 0.5, 0]} rotation={[0, i * 0.2, 0]}>
    <mesh><boxGeometry args={[0.6, 0.46, 0.5]} /><meshStandardMaterial color="#d8d2bf" roughness={0.7} /></mesh>
    <mesh position={[0, 0.02, 0.255]}><planeGeometry args={[0.42, 0.3]} /><meshStandardMaterial ref={i ? m : undefined} color="#102018" emissive={i ? color : '#6fe8a0'} emissiveIntensity={0.9} /></mesh></group>)}</group> }
const Tower: FC<DP> = ({ color }) => <group><mesh position={[0, 0.45, 0]}><boxGeometry args={[0.32, 0.9, 0.55]} /><meshStandardMaterial color="#cfc8b4" roughness={0.7} /></mesh>
  <mesh position={[0, 0.7, 0.28]}><boxGeometry args={[0.22, 0.03, 0.01]} /><meshStandardMaterial color="#222" /></mesh><mesh position={[-0.1, 0.25, 0.28]}><circleGeometry args={[0.03, 12]} /><Em c={color} /></mesh></group>
const Cubes: FC<DP> = ({ color, accent }) => { const g = useRef<THREE.Group>(null); rot(g, 'y', 0.5)
  return <group ref={g} position={[0, 1.1, 0]}>{[[color, 0, 0], [accent, 0.28, 0.32], ['#ffffff', -0.26, 0.6]].map(([c, x, y], i) =>
    <mesh key={i} position={[x as number, (y as number) - 0.2, 0]} rotation={[0.3 * i, 0.4 * i, 0]}><boxGeometry args={[0.28, 0.28, 0.28]} /><meshStandardMaterial color={c as string} roughness={0.35} /></mesh>)}</group> }
const Orb: FC<DP> = ({ color }) => <group><mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.25, 0.3, 0.8, 24]} /><meshStandardMaterial color="#f4f4f0" /></mesh>
  <mesh position={[0, 1.0, 0]}><sphereGeometry args={[0.24, 24, 16]} /><meshStandardMaterial color={color} roughness={0.2} metalness={0.2} /></mesh></group>
const Network: FC<DP> = ({ color, accent }) => { const g = useRef<THREE.Group>(null); rot(g, 'y', 0.35)
  const { pts, lines } = useMemo(() => { const L = [[0, 0.9, 0], [0, 1.2, 0.3], [0, 1.5, -0.3], [0, 1.0, -0.3], [0.35, 1.3, 0], [0.35, 0.95, 0.25], [0.35, 1.6, 0.1]]
    const seg: number[] = []; for (let i = 0; i < 3; i++) for (let j = 3; j < 7; j++) { const a = L[i], b = L[j]; seg.push(...a, ...b) }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); return { pts: L, lines: geo } }, [])
  return <group ref={g}>{pts.map((p, i) => <mesh key={i} position={p as [number, number, number]}><sphereGeometry args={[0.06, 12, 8]} /><Em c={i % 2 ? color : accent} i={2} /></mesh>)}
    <lineSegments geometry={lines}><lineBasicMaterial color={accent} transparent opacity={0.6} /></lineSegments></group> }
const Prism: FC<DP> = ({ color }) => { const g = useRef<THREE.Group>(null); rot(g, 'y', 0.8)
  return <group><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.2, 0.26, 0.6, 6]} /><meshStandardMaterial color="#14151c" metalness={0.6} roughness={0.3} /></mesh>
    <group ref={g} position={[0, 1.0, 0]}><mesh><octahedronGeometry args={[0.28]} /><Em c={color} i={1.2} /></mesh></group></group> }
const Gyro: FC<DP> = ({ color, accent }) => { const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null), c = useRef<THREE.Mesh>(null); rot(a, 'x', 0.9); rot(b, 'z', 0.6); rot(c, 'y', 0.5)
  return <group position={[0, 1.1, 0]}><mesh ref={c}><icosahedronGeometry args={[0.17, 0]} /><meshStandardMaterial color={accent} metalness={0.9} roughness={0.2} wireframe /></mesh>
    <group ref={a}><mesh><torusGeometry args={[0.32, 0.015, 8, 48]} /><Em c={color} i={1.6} /></mesh></group><group ref={b}><mesh><torusGeometry args={[0.42, 0.015, 8, 48]} /><Em c={accent} i={1.6} /></mesh></group></group> }
const Chip: FC<DP> = ({ color, accent }) => <group><mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.07, 0.1, 1, 12]} /><meshStandardMaterial color="#1a1a22" metalness={0.8} /></mesh>
  <mesh position={[0, 1.08, 0]}><boxGeometry args={[0.5, 0.05, 0.5]} /><meshStandardMaterial color="#20202a" metalness={0.8} roughness={0.3} /></mesh>
  <mesh position={[0, 1.11, 0]}><boxGeometry args={[0.26, 0.02, 0.26]} /><Em c={color} i={1.6} /></mesh>
  {[-0.2, 0.2].map(x => <mesh key={x} position={[x, 1.1, 0]}><boxGeometry args={[0.02, 0.01, 0.4]} /><Em c={accent} /></mesh>)}</group>
const Tree: FC<DP> = ({ color }) => <group><mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.26, 0.2, 0.3, 14]} /><meshStandardMaterial color="#8a5a3a" roughness={0.8} /></mesh>
  <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.05, 0.07, 0.8, 8]} /><meshStandardMaterial color="#5a3d26" /></mesh>
  <mesh position={[0, 1.25, 0]}><sphereGeometry args={[0.38, 16, 12]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
  <mesh position={[0.18, 1.0, 0.1]}><sphereGeometry args={[0.24, 14, 10]} /><meshStandardMaterial color="#4d9a52" roughness={0.9} /></mesh></group>
const Turbine: FC<DP> = ({ accent }) => { const r = useRef<THREE.Group>(null); rot(r, 'z', 1.6)
  return <group><mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.03, 0.06, 1.5, 8]} /><meshStandardMaterial color="#f2f2ee" /></mesh>
    <group position={[0, 1.5, 0.05]} ref={r}>{[0, 1, 2].map(i => <mesh key={i} rotation={[0, 0, (i * TAU) / 3]} position={[0, 0, 0]}>
      <boxGeometry args={[0.06, 0.8, 0.015]} /><meshStandardMaterial color={accent} /></mesh>)}</group></group> }
const Planet: FC<DP> = ({ color, accent }) => { const p = useRef<THREE.Mesh>(null), r = useRef<THREE.Mesh>(null); rot(p, 'y', 0.3); rot(r, 'z', 0.2)
  return <group position={[0, 1.15, 0]}><mesh ref={p}><sphereGeometry args={[0.3, 24, 16]} /><meshStandardMaterial color={color} roughness={0.8} emissive={color} emissiveIntensity={0.15} /></mesh>
    <mesh ref={r} rotation={[1.2, 0, 0]}><torusGeometry args={[0.5, 0.015, 6, 48]} /><Em c={accent} /></mesh>
    <mesh position={[0, -1.15, 0]}><cylinderGeometry args={[0.18, 0.24, 0.1, 16]} /><meshStandardMaterial color="#20232b" metalness={0.7} /></mesh></group> }
const Antenna: FC<DP> = ({ color }) => { const d = useRef<THREE.Group>(null); rot(d, 'y', 0.4)
  return <group><mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.025, 0.04, 1.2, 8]} /><meshStandardMaterial color="#9aa0aa" metalness={0.8} /></mesh>
    <group ref={d} position={[0, 1.2, 0]}><mesh rotation={[-0.9, 0, 0]}><sphereGeometry args={[0.32, 20, 10, 0, TAU, 0, 0.9]} /><meshStandardMaterial color="#d4d8de" metalness={0.6} roughness={0.3} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.22, -0.2]}><sphereGeometry args={[0.03, 8, 8]} /><Em c={color} i={2} /></mesh></group></group> }
const Helix: FC<DP> = ({ color, accent }) => { const g = useRef<THREE.Group>(null); rot(g, 'y', 0.5)
  return <group ref={g} position={[0, 0.2, 0]}>{Array.from({ length: 20 }, (_, i) => { const t = i * 0.45, y = i * 0.075
    return <group key={i} position={[0, y, 0]}><mesh position={[Math.cos(t) * 0.22, 0, Math.sin(t) * 0.22]}><sphereGeometry args={[0.05, 8, 6]} /><Em c={color} i={1.6} /></mesh>
      <mesh position={[-Math.cos(t) * 0.22, 0, -Math.sin(t) * 0.22]}><sphereGeometry args={[0.05, 8, 6]} /><Em c={accent} i={1.6} /></mesh></group> })}</group> }
const Cell: FC<DP> = ({ color, accent }) => { const g = useRef<THREE.Mesh>(null); useFrame(({ clock }) => { if (g.current) g.current.scale.setScalar(1 + 0.06 * Math.sin(clock.elapsedTime * 1.6)) })
  return <group><mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.2, 0.26, 0.4, 14]} /><meshStandardMaterial color="#0d2623" metalness={0.3} /></mesh>
    <mesh ref={g} position={[0, 0.9, 0]}><sphereGeometry args={[0.32, 20, 14]} /><meshStandardMaterial color={color} transparent opacity={0.55} emissive={color} emissiveIntensity={0.5} roughness={0.2} /></mesh>
    <mesh position={[0.06, 0.92, 0]}><sphereGeometry args={[0.11, 12, 8]} /><Em c={accent} i={1.5} /></mesh></group> }
const Column: FC<DP> = ({ color, accent }) => { const a = useRef<THREE.Mesh>(null), b = useRef<THREE.Mesh>(null); rot(a, 'y', 0.9); rot(b, 'y', -0.6)
  return <group><mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.28, 0.3, 0.1, 24]} /><meshStandardMaterial color="#cfdde5" metalness={0.5} roughness={0.2} /></mesh>
    <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.22, 0.22, 1.7, 24, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    {[0.5, 0.9, 1.3].map((y, i) => <mesh key={y} ref={i === 1 ? a : i === 2 ? b : undefined} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.012, 6, 40]} /><Em c={accent} i={2} /></mesh>)}</group> }
const Poly: FC<DP> = ({ color }) => { const g = useRef<THREE.Mesh>(null); rot(g, 'y', 0.6); rot(g, 'x', 0.3)
  return <group><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.1, 0.16, 0.6, 12]} /><meshStandardMaterial color="#cfdde5" metalness={0.6} roughness={0.2} /></mesh>
    <mesh ref={g} position={[0, 1.05, 0]}><dodecahedronGeometry args={[0.26]} /><meshBasicMaterial color={color} wireframe /></mesh></group> }
const Clock: FC<DP> = ({ color, accent }) => { const h = useRef<THREE.Mesh>(null), m = useRef<THREE.Mesh>(null); rot(m, 'z', -0.8); rot(h, 'z', -0.07)
  return <group position={[0, 1.2, 0]}><mesh><torusGeometry args={[0.4, 0.035, 10, 48]} /><meshStandardMaterial color={color} metalness={0.9} roughness={0.3} /></mesh>
    <mesh position={[0, 0, -0.01]}><circleGeometry args={[0.4, 32]} /><meshStandardMaterial color="#f2ebd9" /></mesh>
    <mesh ref={h} position={[0, 0.09, 0.01]}><boxGeometry args={[0.025, 0.18, 0.01]} /><meshStandardMaterial color="#26231f" /></mesh>
    <mesh ref={m} position={[0, 0.14, 0.02]}><boxGeometry args={[0.015, 0.28, 0.01]} /><meshStandardMaterial color={accent} metalness={0.6} /></mesh>
    <mesh position={[0, -1.2, 0]}><cylinderGeometry args={[0.2, 0.26, 0.08, 16]} /><meshStandardMaterial color="#26231f" metalness={0.5} /></mesh>
    <mesh position={[0, -0.6, 0]}><cylinderGeometry args={[0.02, 0.03, 1.2, 8]} /><meshStandardMaterial color="#26231f" metalness={0.5} /></mesh></group> }
const Hourglass: FC<DP> = ({ color }) => <group position={[0, 0.6, 0]}><mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.16, 0.36, 16]} /><meshStandardMaterial color={color} transparent opacity={0.6} /></mesh>
  <mesh position={[0, -0.16, 0]}><coneGeometry args={[0.16, 0.36, 16]} /><meshStandardMaterial color={color} transparent opacity={0.6} /></mesh>
  {[0.42, -0.38].map(y => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.2, 0.2, 0.04, 16]} /><meshStandardMaterial color="#26231f" metalness={0.5} /></mesh>)}</group>
const DECOR: Record<Style, [FC<DP>, FC<DP>]> = { retro: [Crt, Tower], flat: [Cubes, Orb], neural: [Network, Prism], ai: [Gyro, Chip], eco: [Tree, Turbine],
  space: [Planet, Antenna], bio: [Helix, Cell], holo: [Column, Poly], memory: [Clock, Hourglass] }

/* ---------- plafond immersif ---------- */
function Ceiling({ th, a0, a1, ac, n, mats, st }: { th: Theme; a0: number; a1: number; ac: number; n: number; mats: Mats; st: St }) {
  const m = n > 1 ? 0.01 : 0
  const panel = useMemo(() => ringGeo(R_RW + 0.04, R_ROOM - 0.06, a0 + m, a1 - m, 0.03), [a0, a1])
  const arcs = useMemo(() => [4.3, 5.4, 6.5].map(r => ringGeo(r, r + 0.05, a0 + (n > 1 ? 0.06 : 0), a1 - (n > 1 ? 0.06 : 0), 0.02)), [a0, a1])
  const stars = useMemo(() => { const r = rng(th.year + 9), p: number[] = []; for (let i = 0; i < 90; i++) { const a = a0 + r() * (a1 - a0), rr = R_RW + 0.3 + r() * (R_ROOM - R_RW - 0.6); p.push(Math.cos(a) * rr, 0, -Math.sin(a) * rr) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g }, [a0, a1])
  const y = WALL_H - 0.045, s = th.style, star = useRef<THREE.PointsMaterial>(null)
  useFrame(({ clock }) => { if (star.current) star.current.opacity = (0.3 + 0.7 * st.lit) * (0.8 + 0.2 * Math.sin(clock.elapsedTime * 2)) })
  return <group>
    <mesh geometry={panel} position={[0, y, 0]} material={mats.ceil} />
    {(s === 'neural' || s === 'ai' || s === 'holo' || s === 'memory' || s === 'flat' || s === 'bio') && arcs.map((g, i) => <mesh key={i} geometry={g} position={[0, y - 0.01, 0]} material={i % 2 ? mats.glow2 : mats.glow} />)}
    {s === 'retro' && [-0.28, 0, 0.28].map(d => <mesh key={d} position={pos(ac + d * (n > 1 ? 1 : 3), 5.4, y - 0.04)} rotation={[0, ac + d * (n > 1 ? 1 : 3), 0]} material={mats.glow}><boxGeometry args={[2.6, 0.04, 0.14]} /></mesh>)}
    {s === 'space' && <points geometry={stars} position={[0, y - 0.02, 0]}><pointsMaterial ref={star} color="#ffffff" size={0.05} transparent depthWrite={false} /></points>}
    {s === 'eco' && <mesh position={pos(ac, 5.4, y - 0.02)} rotation={[0, ac, 0]} material={mats.glow}><boxGeometry args={[2.4, 0.02, 1.6]} /></mesh>}
    {s === 'bio' && [-0.2, 0, 0.2].map((d, i) => <mesh key={i} position={pos(ac + d * (n > 1 ? 1 : 4), 5.2 + i * 0.5, y - 0.3)} material={mats.glow2}><sphereGeometry args={[0.16, 14, 10]} /></mesh>)}
  </group>
}

/* ---------- corps complet de la chambre (textures, panneaux, décor) ---------- */
function RoomBody({ k, n, fi, th, mats, st, locked }: { k: number; n: number; fi: number; th: Theme; mats: Mats; st: St; locked: boolean }) {
  const { a0, a1, ac } = roomAng(n, k), s = th.style
  const segs: [number, number][] = [[a0, ac - DOOR_R], [ac + DOOR_R, a1]]
  const g = useMemo(() => ({
    floor: ringGeo(R_RW + 0.04, R_ROOM - 0.06, a0, a1, 0.004),
    backUp: ringGeo(R_ROOM - 0.04, R_ROOM, a0, a1, WALL_H - 1.1), backWain: ringGeo(R_ROOM - 0.045, R_ROOM, a0, a1, 1.1),
    backStrip: ringGeo(R_ROOM - 0.075, R_ROOM - 0.04, a0, a1, 0.05), backStrip2: ringGeo(R_ROOM - 0.075, R_ROOM - 0.04, a0, a1, 0.04),
    inUp: segs.map(([sa, ea]) => ringGeo(R_RW, R_RW + 0.04, sa, ea, WALL_H - 1.1)), inWain: segs.map(([sa, ea]) => ringGeo(R_RW, R_RW + 0.045, sa, ea, 1.1)),
    inStrip: segs.map(([sa, ea]) => ringGeo(R_RW + 0.04, R_RW + 0.075, sa, ea, 0.05)),
    lintel: ringGeo(R_RW, R_RW + 0.04, ac - DOOR_R, ac + DOOR_R, WALL_H - 2.4), halo: ringGeo(0.5, 0.58, 0, TAU, 0.01),
  }), [a0, a1, ac])
  const floorMat = useMemo(() => new THREE.MeshStandardMaterial({ map: floorTex(th), roughness: s === 'neural' || s === 'holo' || s === 'memory' ? 0.22 : 0.65, metalness: s === 'neural' || s === 'space' ? 0.35 : 0.05 }), [th])
  const ent = entranceTex(th, locked), ev = eventsTex(th), tech = techTex(th)
  const backAng = n === 1 ? ac + Math.PI : ac
  const ribs = useMemo(() => { const c = n === 1 ? 14 : 5, step = n === 1 ? TAU / c : (a1 - a0) / (c + 1); return Array.from({ length: c }, (_, j) => (n === 1 ? a0 : a0 + step) + j * step) }, [a0, a1])
  const ribMat = ['neural', 'ai', 'holo', 'space', 'bio', 'memory'].includes(s) ? mats.glow : mats.dark
  const slots = n === 1 ? [ac + Math.PI / 2, ac - Math.PI / 2] : [a0 + 0.13, a1 - 0.13]
  const rD = n === 1 ? 6.4 : 6.8
  return <group>
    <mesh geometry={g.floor} position={[0, 0.001, 0]} material={floorMat} />
    {/* murs : partie haute, soubassement, filets lumineux */}
    <mesh geometry={g.backUp} position={[0, 1.1, 0]} material={mats.wall} /><mesh geometry={g.backWain} material={mats.wain} />
    <mesh geometry={g.backStrip} position={[0, 1.07, 0]} material={mats.glow} /><mesh geometry={g.backStrip2} position={[0, 3.3, 0]} material={mats.glow2} />
    {g.inUp.map((x, i) => <mesh key={`u${i}`} geometry={x} position={[0, 1.1, 0]} material={mats.wall} />)}
    {g.inWain.map((x, i) => <mesh key={`w${i}`} geometry={x} material={mats.wain} />)}
    {g.inStrip.map((x, i) => <mesh key={`s${i}`} geometry={x} position={[0, 1.07, 0]} material={mats.glow} />)}
    <mesh geometry={g.lintel} position={[0, 2.4, 0]} material={mats.wall} />
    {ribs.map((a, j) => <mesh key={j} position={pos(a, R_ROOM - 0.08, 1.9)} rotation={[0, a, 0]} material={ribMat}><boxGeometry args={[0.06, 3.6, 0.07]} /></mesh>)}
    <Ceiling th={th} a0={a0} a1={a1} ac={ac} n={n} mats={mats} st={st} />
    {/* plaque d'entrée, panneau du fond et panneau des technologies */}
    <ArcPanel a={ac} r={R_HALL - 0.02} w={0.5} y={3.12} h={1.2} map={ent} inside st={st} always />
    <ArcPanel a={backAng} r={R_ROOM - 0.1} w={0.56} y={2.75} h={1.6} map={ev} inside st={st} base={0.95} />
    <ArcPanel a={ac} r={R_RW + 0.09} w={0.4} y={3.1} h={0.78} map={tech} inside={false} st={st} base={0.92} />
    {/* décor propre à l'époque */}
    {!locked && slots.map((a, i) => { const D = DECOR[s][i]; return <group key={i} position={pos(a, rD, 0)} rotation={[0, a - Math.PI / 2, 0]}><D color={th.color} accent={th.accent} /></group> })}
    {/* chemin lumineux de la porte vers les vitrines et repères numérotés au sol */}
    <mesh position={pos(ac, (R_RW + 0.3 + 5.2) / 2, 0.006)} rotation={[0, ac, 0]} material={mats.glow}><boxGeometry args={[5.2 - R_RW - 0.3, 0.008, 0.06]} /></mesh>
    {[0, 1, 2, 3].map(i => { const v = vitPos(n, k, i), cc = CAT[(Object.keys(CAT) as (keyof typeof CAT)[])[i]].color
      return <group key={i} position={pos(v.a, v.r, 0)} rotation={[0, v.a - Math.PI / 2, 0]}>
        <mesh geometry={g.halo} position={[0, 0.006, 0]}><meshBasicMaterial color={cc} transparent opacity={locked ? 0.1 : 0.85} /></mesh>
        <mesh position={[0, 0.012, 0.95]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.34, 0.34]} /><meshBasicMaterial map={numTex(i)} transparent depthWrite={false} /></mesh></group> })}
  </group>
}

/* ---------- habillage complet : lumières, portail animé, corps (chargé à la demande) ---------- */
export function RoomTheme({ year, k, n, fi, locked, dim, full }: { year: number; k: number; n: number; fi: number; locked: boolean; dim: number; full: boolean }) {
  const th = themeOf(year), mats = getMats(th), S = SP[th.style], { warpTo, restore } = useMuseum()
  const { ac } = roomAng(n, k), st = useMemo<St>(() => ({ open: 0, lit: 0.35 }), [])
  const geo = useMemo(() => ({
    left: ringGeo(R_HALL + 0.03, R_RW - 0.03, ac - DOOR_R, ac, 2.4), right: ringGeo(R_HALL + 0.03, R_RW - 0.03, ac, ac + DOOR_R, 2.4),
    seamL: ringGeo(R_HALL + 0.02, R_RW - 0.02, ac - 0.014, ac, 2.4), seamR: ringGeo(R_HALL + 0.02, R_RW - 0.02, ac, ac + 0.014, 2.4),
    veil: ringGeo(R_HALL + 0.045, R_HALL + 0.05, ac - DOOR_R, ac + DOOR_R, 2.4), arch: ringGeo(R_HALL - 0.03, R_RW + 0.03, ac - DOOR_R - 0.03, ac + DOOR_R + 0.03, 0.09),
    sill: ringGeo(R_HALL, R_RW, ac - DOOR_R, ac + DOOR_R, 0.012) }), [ac])
  const L = useRef<THREE.Group>(null), R = useRef<THREE.Group>(null), veil = useRef<THREE.MeshBasicMaterial>(null)
  const room = useRef<THREE.PointLight>(null), door = useRef<THREE.PointLight>(null)
  const dc = useMemo(() => ({ x: Math.cos(ac) * 3.6, z: -Math.sin(ac) * 3.6 }), [ac])
  const lightCol = useMemo(() => mix(S.light, th.accent, 0.3), [th])
  useFrame(({ clock }, d) => {
    const dt = Math.min(d, 0.05), here = W.floor === fi && W.room === k, near = W.floor === fi && Math.hypot(W.x - dc.x, W.z - dc.z) < 3
    st.open = THREE.MathUtils.damp(st.open, !locked && (here || near) ? 1 : 0, 4, dt)
    st.lit = THREE.MathUtils.damp(st.lit, locked ? 0.08 : here ? 1 : near ? 0.7 : 0.35, here ? 2.2 : 3.2, dt)
    if (L.current) L.current.rotation.y = -DOOR_R * 0.98 * st.open
    if (R.current) R.current.rotation.y = DOOR_R * 0.98 * st.open
    if (veil.current) veil.current.opacity = locked ? 0.1 : 0.55 * (1 - st.open) * (0.8 + 0.2 * Math.sin(clock.elapsedTime * 3 + k))
    if (room.current) room.current.intensity = 22 * dim * (0.15 + 0.85 * st.lit)
    if (door.current) door.current.intensity = locked ? 0.3 : (1.2 + 5 * st.open + 5 * Math.sin(st.open * Math.PI)) * dim
    mats.glow.emissiveIntensity = (0.2 + 1.6 * st.lit) * S.glow; mats.glow2.emissiveIntensity = (0.2 + 1.6 * st.lit) * S.glow
  })
  const fm = locked ? GREY : mats.glow
  return <group>
    <pointLight ref={room} position={pos(ac, 5.2, 3.3)} color={lightCol} intensity={8} distance={9} />
    <pointLight ref={door} position={pos(ac, R_HALL - 0.8, 2.1)} color={th.accent} intensity={1.5} distance={5} />
    {/* portail : cadre lumineux, deux vantaux coulissants et voile d'énergie */}
    <mesh geometry={geo.arch} position={[0, 2.4, 0]} material={fm} /><mesh geometry={geo.sill} position={[0, 0.003, 0]} material={fm} />
    {[-1, 1].map(sd => <mesh key={sd} position={pos(ac + sd * (DOOR_R + 0.015), 3.6, 1.2)} rotation={[0, ac, 0]} material={fm}><boxGeometry args={[0.3, 2.4, 0.06]} /></mesh>)}
    {!locked && <>
      <group ref={L}><mesh geometry={geo.left} material={mats.door} /><mesh geometry={geo.seamL} material={mats.glow} /></group>
      <group ref={R}><mesh geometry={geo.right} material={mats.door} /><mesh geometry={geo.seamR} material={mats.glow} /></group>
      <mesh geometry={geo.veil}><meshBasicMaterial ref={veil} color={th.accent} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh></>}
    {/* cible interactive : entrer (côté hall) ou revenir à l'étage (côté chambre) */}
    {!locked && <Hot id={`enter-${year}`} floor={fi} args={[0.5, 2.4, 1.6]} position={pos(ac, 3.6, 1.2)} rotation={[0, ac, 0]}
      label={`🚪 ${year} — ${th.name} · appuyez pour entrer`} can={() => W.floor === fi && W.room === -1 && W.phase === 'idle'} use={() => warpTo(year, 'in')} />}
    {!locked && <Hot id={`exit-${year}`} floor={fi} args={[0.4, 2.4, 1.6]} position={pos(ac, R_RW + 0.45, 1.2)} rotation={[0, ac, 0]}
      label="↩ Revenir au hall de l'étage" can={() => W.floor === fi && W.room === k && W.phase === 'idle'} use={() => warpTo(year, 'out')} />}
    {locked && <Hot id={`enter-${year}`} floor={fi} args={[0.5, 2.4, 1.6]} position={pos(ac, 3.6, 1.2)} rotation={[0, ac, 0]}
      label="🔒 Souvenir effacé — appuyez pour tenter de vous en souvenir" can={() => W.floor === fi && W.room === -1} use={() => restore(year)} />}
    {full && <RoomBody k={k} n={n} fi={fi} th={th} mats={mats} st={st} locked={locked} />}
  </group>
}
