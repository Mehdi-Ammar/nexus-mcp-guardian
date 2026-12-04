// Maquettes 3D exposées dans les vitrines : une par événement (clé « object » du contenu).
// Formes simples (primitives Three.js), à l'échelle d'une vitrine (environ 0,6 m), colorées selon la catégorie.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type FC, type ReactNode } from 'react'
import * as THREE from 'three'

type P = { c: string; a: string } // c : couleur de la catégorie, a : couleur claire (lumière)
type V3 = [number, number, number]
const TAU = Math.PI * 2

const Mt = ({ c, m = 0.25, r = 0.45, e = 0, t }: { c: string; m?: number; r?: number; e?: number; t?: number }) =>
  <meshStandardMaterial color={c} metalness={m} roughness={r} emissive={c} emissiveIntensity={e} transparent={t !== undefined} opacity={t ?? 1} />
const Glow = ({ c, i = 1.6 }: { c: string; i?: number }) => <meshStandardMaterial color="#111" emissive={c} emissiveIntensity={i} toneMapped={false} />
const Glass = ({ c = '#dfefff', o = 0.3 }: { c?: string; o?: number }) => <meshPhysicalMaterial color={c} transparent opacity={o} roughness={0.05} metalness={0} depthWrite={false} />
const DARK = '#24262c', STEEL = '#b9bcc4', WHITE = '#eef0f2', GOLD = '#d6a84a'

const B = ({ s, p, r, children }: { s: V3; p?: V3; r?: V3; children: ReactNode }) => <mesh position={p} rotation={r}><boxGeometry args={s} />{children}</mesh>
const S = ({ rad, p, sc, children }: { rad: number; p?: V3; sc?: V3; children: ReactNode }) => <mesh position={p} scale={sc}><sphereGeometry args={[rad, 24, 16]} />{children}</mesh>
const C = ({ r1, r2, h, p, r, seg = 24, children }: { r1: number; r2: number; h: number; p?: V3; r?: V3; seg?: number; children: ReactNode }) =>
  <mesh position={p} rotation={r}><cylinderGeometry args={[r1, r2, h, seg]} />{children}</mesh>
const T = ({ R, tube, p, r, arc = TAU, children }: { R: number; tube: number; p?: V3; r?: V3; arc?: number; children: ReactNode }) =>
  <mesh position={p} rotation={r}><torusGeometry args={[R, tube, 12, 48, arc]} />{children}</mesh>
const Spin: FC<{ ax?: 'x' | 'y' | 'z'; s?: number; children: ReactNode; p?: V3; r?: V3 }> = ({ ax = 'y', s = 1, children, p, r }) => {
  const g = useRef<THREE.Group>(null); useFrame((_, d) => { if (g.current) g.current.rotation[ax] += d * s })
  return <group ref={g} position={p} rotation={r}>{children}</group>
}
const Pts = ({ n, f, size = 0.02, c }: { n: number; f: (i: number) => V3; size?: number; c: string }) => {
  const geo = useMemo(() => { const p: number[] = []; for (let i = 0; i < n; i++) p.push(...f(i)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g }, [n])
  return <points geometry={geo}><pointsMaterial color={c} size={size} transparent opacity={0.9} depthWrite={false} toneMapped={false} /></points>
}
const Line = ({ pts, c, o = 0.8 }: { pts: V3[]; c: string; o?: number }) => {
  const geo = useMemo(() => new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(...p))), [])
  return <lineSegments geometry={geo}><lineBasicMaterial color={c} transparent opacity={o} toneMapped={false} /></lineSegments>
}
const Tube = ({ pts, r, c, e = 0.3 }: { pts: V3[]; r: number; c: string; e?: number }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 80, r, 8), [])
  return <mesh geometry={geo}><Mt c={c} e={e} r={0.35} /></mesh>
}
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }

/* ---------- objets du quotidien et technologies ---------- */
const Phone: FC<P> = ({ c, a }) => <group rotation={[0, 0, 0.12]}><B s={[0.22, 0.42, 0.03]}><Mt c={DARK} m={0.6} r={0.2} /></B>
  <B s={[0.19, 0.36, 0.005]} p={[0, 0.005, 0.017]}><Glow c={a} i={0.9} /></B>
  {[0, 1, 2, 3, 4, 5].map(i => <B key={i} s={[0.04, 0.04, 0.004]} p={[-0.05 + (i % 3) * 0.05, 0.11 - Math.floor(i / 3) * 0.06, 0.021]}><Glow c={i % 2 ? c : WHITE} i={1.2} /></B>)}</group>
const Tablet: FC<P> = ({ a }) => <group rotation={[-0.25, 0, 0]}><B s={[0.46, 0.34, 0.025]}><Mt c="#3a3c42" m={0.6} r={0.25} /></B>
  <B s={[0.41, 0.29, 0.005]} p={[0, 0, 0.014]}><Glow c={a} i={0.8} /></B></group>
const Book: FC<P> = ({ c, a }) => <group rotation={[-0.4, 0, 0]}>{[-1, 1].map(s => <B key={s} s={[0.22, 0.3, 0.02]} p={[s * 0.115, 0, 0]} r={[0, s * 0.15, 0]}><Mt c={WHITE} r={0.8} /></B>)}
  <B s={[0.48, 0.32, 0.015]} p={[0, 0, -0.02]}><Mt c={c} /></B><B s={[0.16, 0.12, 0.005]} p={[0.12, 0.03, 0.03]}><Glow c={a} i={1} /></B></group>
const Apps: FC<P> = ({ c, a }) => <group>{Array.from({ length: 9 }, (_, i) => <B key={i} s={[0.1, 0.1, 0.04]} p={[((i % 3) - 1) * 0.13, (1 - Math.floor(i / 3)) * 0.13, 0]}>
  <Mt c={[c, a, WHITE][i % 3]} e={0.3} r={0.3} /></B>)}</group>
const Chip: FC<P> = ({ c, a }) => <group rotation={[0.5, 0, 0]}><B s={[0.4, 0.04, 0.4]}><Mt c="#1d1f26" m={0.7} r={0.3} /></B>
  <B s={[0.2, 0.02, 0.2]} p={[0, 0.03, 0]}><Glow c={a} i={1.4} /></B>
  {Array.from({ length: 16 }, (_, i) => { const s = i % 4, k = Math.floor(i / 4) - 1.5; const p: V3 = s === 0 ? [k * 0.08, 0, 0.21] : s === 1 ? [k * 0.08, 0, -0.21] : s === 2 ? [0.21, 0, k * 0.08] : [-0.21, 0, k * 0.08]
    return <B key={i} s={s < 2 ? [0.025, 0.012, 0.04] : [0.04, 0.012, 0.025]} p={p}><Mt c={GOLD} m={0.9} r={0.25} /></B> })}
  <T R={0.06} tube={0.008} p={[0, 0.045, 0]} r={[Math.PI / 2, 0, 0]}><Glow c={c} /></T></group>
const Photonic: FC<P> = ({ c, a }) => <group><Chip c={c} a={a} />{[-0.08, 0, 0.08].map(z => <B key={z} s={[0.5, 0.008, 0.008]} p={[0, 0.06, z]} r={[0.5, 0, 0]}><Glow c="#ff4fd8" i={2.2} /></B>)}</group>
const Server: FC<P> = ({ c, a }) => <group><B s={[0.32, 0.5, 0.26]}><Mt c="#1d1f26" m={0.5} r={0.4} /></B>
  {Array.from({ length: 6 }, (_, i) => <B key={i} s={[0.28, 0.05, 0.005]} p={[0, 0.2 - i * 0.08, 0.131]}><Mt c="#30333c" /></B>)}
  {Array.from({ length: 12 }, (_, i) => <S key={i} rad={0.008} p={[0.1 - (i % 2) * 0.03, 0.2 - Math.floor(i / 2) * 0.08, 0.136]}><Glow c={i % 3 ? a : c} i={2} /></S>)}</group>
const Mic: FC<P> = ({ c, a }) => <group><S rad={0.1} p={[0, 0.12, 0]} sc={[1, 1.4, 1]}><Mt c={STEEL} m={0.8} r={0.3} /></S>
  <C r1={0.025} r2={0.025} h={0.22} p={[0, -0.1, 0]}><Mt c={DARK} /></C><T R={0.14} tube={0.01} p={[0, 0.05, 0]} arc={Math.PI} r={[0, 0, Math.PI]}><Mt c={DARK} /></T>
  {[0.22, 0.3, 0.38].map((r, i) => <T key={r} R={r} tube={0.006} p={[0, 0.12, 0]} arc={1.2} r={[0, 0, -0.6]}><Glow c={i ? a : c} /></T>)}</group>
const Chat: FC<P> = ({ c, a }) => <group><B s={[0.42, 0.26, 0.06]} p={[0, 0.05, 0]}><Mt c={c} e={0.25} r={0.3} /></B>
  <C r1={0} r2={0.06} h={0.1} p={[-0.12, -0.12, 0]} r={[0, 0, 0.6]} seg={3}><Mt c={c} e={0.25} /></C>
  {[-0.1, 0, 0.1].map(x => <S key={x} rad={0.025} p={[x, 0.05, 0.035]}><Glow c={a} i={2} /></S>)}</group>
const Coin: FC<P> = ({ a }) => <group rotation={[Math.PI / 2 - 0.3, 0, 0]}><C r1={0.2} r2={0.2} h={0.04} seg={40}><Mt c={GOLD} m={0.95} r={0.2} /></C>
  <B s={[0.05, 0.05, 0.22]} p={[0, 0.03, 0]} r={[0, 0, 0]}><Glow c={a} i={1} /></B><B s={[0.14, 0.05, 0.04]} p={[0.02, 0.03, 0.05]}><Glow c={a} i={1} /></B><B s={[0.14, 0.05, 0.04]} p={[0.02, 0.03, -0.05]}><Glow c={a} i={1} /></B></group>
const Antenna: FC<P> = ({ c, a }) => <group><C r1={0.02} r2={0.04} h={0.6} p={[0, -0.02, 0]}><Mt c={STEEL} m={0.8} /></C>
  {[0, 1, 2].map(i => <B key={i} s={[0.08, 0.2, 0.03]} p={[Math.cos(i * TAU / 3) * 0.07, 0.18, Math.sin(i * TAU / 3) * 0.07]} r={[0, -i * TAU / 3 + Math.PI / 2, 0]}><Mt c={WHITE} /></B>)}
  {[0.15, 0.25].map(r => <T key={r} R={r} tube={0.005} p={[0, 0.18, 0]} r={[Math.PI / 2, 0, 0]}><Glow c={r > 0.2 ? c : a} /></T>)}</group>
const Dish: FC<P> = ({ c, a }) => <group><C r1={0.03} r2={0.05} h={0.25} p={[0, -0.18, 0]}><Mt c={STEEL} m={0.7} /></C>
  <group rotation={[-0.7, 0, 0]} position={[0, 0.02, 0]}><mesh><sphereGeometry args={[0.3, 32, 12, 0, TAU, 0, 0.75]} /><meshStandardMaterial color={WHITE} side={THREE.DoubleSide} metalness={0.3} roughness={0.4} /></mesh>
    <C r1={0.005} r2={0.005} h={0.26} p={[0, 0.1, 0]}><Mt c={DARK} /></C><S rad={0.025} p={[0, 0.22, 0]}><Glow c={a} i={2} /></S></group>
  <B s={[0.5, 0.01, 0.01]} p={[0.05, 0.25, 0.1]} r={[0, 0, -0.3]}><Glow c={c} i={2.5} /></B></group>
const Camera: FC<P> = ({ c, a }) => <group rotation={[0.3, 0, 0]}><C r1={0.2} r2={0.2} h={0.32} r={[Math.PI / 2, 0, 0]}><Mt c={WHITE} m={0.4} r={0.3} /></C>
  <C r1={0.16} r2={0.16} h={0.02} p={[0, 0, 0.17]} r={[Math.PI / 2, 0, 0]}><meshPhysicalMaterial color="#7aa0ff" transmission={0.5} roughness={0.05} metalness={0.2} /></C>
  <T R={0.205} tube={0.012} p={[0, 0, 0.16]}><Mt c={c} m={0.8} /></T><T R={0.205} tube={0.012} p={[0, 0, -0.16]}><Mt c={c} m={0.8} /></T>
  <B s={[0.12, 0.12, 0.005]} p={[0, 0, 0.181]}><Glow c={a} i={1} /></B></group>
const Battery: FC<P> = ({ c, a }) => <group rotation={[0, 0, 0.3]}><C r1={0.11} r2={0.11} h={0.45}><Mt c={DARK} m={0.6} r={0.3} /></C>
  <C r1={0.112} r2={0.112} h={0.12} p={[0, -0.12, 0]}><Glow c={a} i={1.4} /></C><C r1={0.04} r2={0.04} h={0.04} p={[0, 0.245, 0]}><Mt c={STEEL} m={0.9} /></C>
  <B s={[0.06, 0.012, 0.01]} p={[0, 0.12, 0.11]}><Glow c={c} i={2} /></B><B s={[0.012, 0.06, 0.01]} p={[0, 0.12, 0.11]}><Glow c={c} i={2} /></B></group>
const Solar: FC<P> = ({ c, a }) => <group><C r1={0.02} r2={0.03} h={0.3} p={[0, -0.15, 0]}><Mt c={STEEL} /></C>
  <group rotation={[-0.7, 0, 0]} position={[0, 0.05, 0]}><B s={[0.5, 0.32, 0.02]}><Mt c="#152a55" m={0.5} r={0.2} /></B>
    {Array.from({ length: 24 }, (_, i) => <B key={i} s={[0.07, 0.065, 0.004]} p={[-0.2 + (i % 6) * 0.08, 0.11 - Math.floor(i / 6) * 0.075, 0.012]}><Mt c={i % 7 ? '#2a4fa8' : c} e={0.2} r={0.15} /></B>)}
    <B s={[0.5, 0.01, 0.006]} p={[0, 0.02, 0.016]}><Glow c={a} i={0.6} /></B></group></group>
const Printer: FC<P> = ({ c, a }) => <group><B s={[0.44, 0.02, 0.3]} p={[0, -0.2, 0]}><Mt c={DARK} /></B>
  {[-0.2, 0.2].map(x => <B key={x} s={[0.02, 0.42, 0.02]} p={[x, 0, 0]}><Mt c={STEEL} m={0.8} /></B>)}<B s={[0.44, 0.02, 0.02]} p={[0, 0.2, 0]}><Mt c={STEEL} m={0.8} /></B>
  <B s={[0.07, 0.08, 0.07]} p={[0.02, 0.12, 0]}><Mt c={c} /></B><C r1={0.005} r2={0.015} h={0.05} p={[0.02, 0.06, 0]}><Glow c={a} i={2} /></C>
  {[0, 1, 2, 3].map(i => <C key={i} r1={0.06} r2={0.06} h={0.02} p={[0, -0.18 + i * 0.022, 0]}><Mt c={i === 3 ? a : WHITE} e={i === 3 ? 0.4 : 0} /></C>)}</group>
const Pill: FC<P> = ({ c, a }) => <group rotation={[0, 0, 0.8]}><mesh position={[0, 0.07, 0]}><capsuleGeometry args={[0.07, 0.14, 8, 16]} /><Mt c={c} e={0.2} r={0.25} /></mesh>
  <mesh position={[0, -0.07, 0]}><capsuleGeometry args={[0.07, 0.14, 8, 16]} /><Mt c={WHITE} r={0.3} /></mesh>
  <Spin s={0.6}><S rad={0.03} p={[0.2, 0.05, 0]}><Glow c={a} /></S><S rad={0.02} p={[-0.18, -0.12, 0.05]}><Glow c={a} /></S></Spin></group>
const Vial: FC<P> = ({ c, a }) => <group><C r1={0.07} r2={0.07} h={0.3}><Glass c="#e8f6ff" o={0.4} /></C><C r1={0.065} r2={0.065} h={0.18} p={[0, -0.05, 0]}><Mt c={a} e={0.6} t={0.75} /></C>
  <C r1={0.075} r2={0.075} h={0.06} p={[0, 0.18, 0]}><Mt c={c} m={0.6} /></C><C r1={0.035} r2={0.035} h={0.03} p={[0, 0.225, 0]}><Mt c={STEEL} m={0.9} /></C></group>
const Syringe: FC<P> = ({ c, a }) => <group rotation={[0, 0, 0.9]}><C r1={0.05} r2={0.05} h={0.32}><Glass o={0.45} /></C><C r1={0.045} r2={0.045} h={0.2} p={[0, -0.04, 0]}><Mt c={a} e={0.5} t={0.8} /></C>
  <C r1={0.004} r2={0.004} h={0.16} p={[0, 0.24, 0]}><Mt c={STEEL} m={0.9} /></C><C r1={0.015} r2={0.015} h={0.14} p={[0, -0.22, 0]}><Mt c={c} /></C><B s={[0.14, 0.015, 0.05]} p={[0, -0.29, 0]}><Mt c={c} /></B></group>
const Sample: FC<P> = ({ c, a }) => <group><C r1={0.1} r2={0.1} h={0.28}><Glass o={0.35} /></C><mesh position={[0, -0.06, 0]}><dodecahedronGeometry args={[0.07, 0]} /><Mt c="#3b3732" r={0.95} /></mesh>
  <mesh position={[0.03, -0.1, 0.02]}><icosahedronGeometry args={[0.04, 0]} /><Mt c="#2c2a27" r={0.95} /></mesh><C r1={0.105} r2={0.105} h={0.05} p={[0, 0.16, 0]}><Mt c={c} m={0.7} /></C>
  <Pts n={30} c={a} size={0.015} f={i => [Math.cos(i) * 0.08, -0.12 + (i % 7) * 0.005, Math.sin(i * 1.3) * 0.08]} /></group>
const Petri: FC<P> = ({ c, a }) => <group rotation={[0.5, 0, 0]}><C r1={0.25} r2={0.25} h={0.05} seg={40}><Glass o={0.35} /></C><C r1={0.24} r2={0.24} h={0.02} p={[0, -0.01, 0]} seg={40}><Mt c="#f2e8c8" r={0.6} t={0.8} /></C>
  {Array.from({ length: 9 }, (_, i) => <S key={i} rad={0.02 + (i % 3) * 0.012} p={[Math.cos(i * 2.4) * (0.05 + (i % 4) * 0.04), 0.01, Math.sin(i * 2.4) * (0.05 + (i % 4) * 0.04)]} sc={[1, 0.4, 1]}><Mt c={i % 2 ? c : a} e={0.4} /></S>)}</group>
const Burger: FC<P> = ({ c, a }) => <group><Petri c={c} a={a} /><group position={[0, 0.1, 0]}><S rad={0.13} p={[0, 0.05, 0]} sc={[1, 0.45, 1]}><Mt c="#d8a055" r={0.7} /></S>
  <C r1={0.13} r2={0.13} h={0.04}><Mt c="#7a3a26" r={0.8} /></C><C r1={0.12} r2={0.13} h={0.03} p={[0, -0.035, 0]}><Mt c="#d8a055" r={0.7} /></C></group></group>
const Clock: FC<P> = ({ c, a }) => <group><T R={0.22} tube={0.025}><Mt c={GOLD} m={0.9} r={0.25} /></T><C r1={0.21} r2={0.21} h={0.01} r={[Math.PI / 2, 0, 0]}><Mt c="#f2ebd9" /></C>
  <Spin ax="z" s={-0.8}><B s={[0.012, 0.17, 0.01]} p={[0, 0.08, 0.01]}><Mt c={DARK} /></B></Spin><Spin ax="z" s={-0.1}><B s={[0.02, 0.11, 0.01]} p={[0, 0.05, 0.015]}><Mt c={c} /></B></Spin>
  {Array.from({ length: 12 }, (_, i) => <S key={i} rad={0.01} p={[Math.cos(i * TAU / 12) * 0.18, Math.sin(i * TAU / 12) * 0.18, 0.01]}><Glow c={a} /></S>)}</group>
const Compass: FC<P> = ({ c, a }) => <group rotation={[0.9, 0, 0]}><C r1={0.24} r2={0.24} h={0.04} seg={40}><Mt c={GOLD} m={0.9} r={0.3} /></C><C r1={0.21} r2={0.21} h={0.045} seg={40}><Mt c="#f2ebd9" /></C>
  <Spin s={0.4}><C r1={0} r2={0.035} h={0.36} r={[0, 0, Math.PI / 2]} p={[0, 0.03, 0]} seg={4}><Mt c={c} e={0.3} /></C></Spin><Line c={a} pts={[[-0.2, 0.03, 0], [0.2, 0.03, 0], [0, 0.03, -0.2], [0, 0.03, 0.2]]} /></group>

/* ---------- espace ---------- */
const Rocket: FC<P> = ({ c, a }) => <group><C r1={0.06} r2={0.06} h={0.42}><Mt c={WHITE} r={0.35} /></C><C r1={0} r2={0.06} h={0.14} p={[0, 0.28, 0]}><Mt c={DARK} /></C>
  {[0, 1, 2, 3].map(i => <B key={i} s={[0.015, 0.1, 0.07]} p={[Math.cos(i * Math.PI / 2) * 0.07, -0.17, Math.sin(i * Math.PI / 2) * 0.07]} r={[0, -i * Math.PI / 2, 0]}><Mt c={c} /></B>)}
  <B s={[0.122, 0.04, 0.122]} p={[0, 0.05, 0]}><Mt c={c} e={0.2} /></B><C r1={0.05} r2={0.0} h={0.16} p={[0, -0.3, 0]}><Glow c={a} i={2.5} /></C></group>
const Shuttle: FC<P> = ({ c, a }) => <group rotation={[0, 0.4, 0]}><C r1={0.05} r2={0.06} h={0.4} r={[0, 0, Math.PI / 2]}><Mt c={WHITE} /></C><C r1={0} r2={0.05} h={0.1} p={[0.25, 0, 0]} r={[0, 0, -Math.PI / 2]}><Mt c={DARK} /></C>
  <mesh rotation={[Math.PI / 2, 0, 0]} position={[-0.05, 0, 0]}><cylinderGeometry args={[0.02, 0.22, 0.01, 3]} /><Mt c={DARK} /></mesh>
  <B s={[0.1, 0.12, 0.01]} p={[-0.17, 0.08, 0]}><Mt c={WHITE} /></B><C r1={0.03} r2={0.0} h={0.1} p={[-0.27, 0, 0]} r={[0, 0, Math.PI / 2]}><Glow c={a} i={2} /></C><B s={[0.1, 0.02, 0.122]} p={[0.05, 0.03, 0]}><Mt c={c} /></B></group>
const Capsule: FC<P> = ({ c, a }) => <group><C r1={0.08} r2={0.2} h={0.24}><Mt c={WHITE} m={0.3} r={0.35} /></C><C r1={0.2} r2={0.19} h={0.04} p={[0, -0.14, 0]}><Mt c="#5a3a20" r={0.8} /></C>
  {[-1, 1].map(s => <S key={s} rad={0.025} p={[s * 0.07, 0.03, 0.14]} sc={[1, 1, 0.4]}><Glow c={a} i={1} /></S>)}<B s={[0.17, 0.02, 0.02]} p={[0, 0.07, 0.11]} r={[0.5, 0, 0]}><Mt c={c} /></B></group>
const Orion: FC<P> = ({ c, a }) => <group><group position={[0, 0.12, 0]}><Capsule c={c} a={a} /></group><C r1={0.19} r2={0.19} h={0.2} p={[0, -0.12, 0]}><Mt c={STEEL} m={0.6} /></C>
  {[0, 1, 2, 3].map(i => <B key={i} s={[0.32, 0.005, 0.1]} p={[Math.cos(i * Math.PI / 2 + 0.78) * 0.34, -0.12, Math.sin(i * Math.PI / 2 + 0.78) * 0.34]} r={[0, -(i * Math.PI / 2 + 0.78), 0]}><Mt c="#203a78" m={0.5} r={0.2} /></B>)}
  <C r1={0.04} r2={0.07} h={0.08} p={[0, -0.26, 0]}><Glow c={a} /></C></group>
const Lander: FC<P> = ({ c, a }) => <group><B s={[0.24, 0.16, 0.24]} p={[0, 0.02, 0]} r={[0, 0.78, 0]}><Mt c={GOLD} m={0.9} r={0.35} /></B>
  {[0, 1, 2, 3].map(i => { const x = Math.cos(i * Math.PI / 2) * 0.18, z = Math.sin(i * Math.PI / 2) * 0.18
    return <group key={i}><B s={[0.015, 0.24, 0.015]} p={[x * 0.75, -0.1, z * 0.75]} r={[z * 1.6, 0, -x * 1.6]}><Mt c={STEEL} m={0.8} /></B><C r1={0.04} r2={0.04} h={0.01} p={[x, -0.2, z]}><Mt c={STEEL} /></C></group> })}
  <B s={[0.3, 0.005, 0.14]} p={[0, 0.14, 0]} r={[0, 0, 0.2]}><Mt c="#203a78" m={0.5} r={0.2} /></B><C r1={0.05} r2={0.05} h={0.03} p={[0.06, 0.12, 0.06]}><Mt c={c} /></C><S rad={0.02} p={[-0.06, 0.12, 0.06]}><Glow c={a} /></S></group>
const Rover: FC<P> = ({ c, a }) => <group><B s={[0.34, 0.09, 0.22]} p={[0, 0.02, 0]}><Mt c={WHITE} r={0.4} /></B>
  {[-0.13, 0, 0.13].flatMap(x => [-1, 1].map(s => <C key={`${x}${s}`} r1={0.05} r2={0.05} h={0.04} p={[x, -0.07, s * 0.13]} r={[Math.PI / 2, 0, 0]}><Mt c={DARK} r={0.8} /></C>))}
  <C r1={0.012} r2={0.012} h={0.2} p={[0.1, 0.16, 0.06]}><Mt c={STEEL} /></C><B s={[0.07, 0.05, 0.05]} p={[0.1, 0.27, 0.06]}><Mt c={c} /></B><S rad={0.012} p={[0.14, 0.27, 0.06]}><Glow c={a} i={2} /></S>
  <B s={[0.3, 0.005, 0.18]} p={[-0.02, 0.07, 0]}><Mt c="#203a78" m={0.5} r={0.2} /></B></group>
const Helicopter: FC<P> = ({ c, a }) => <group><B s={[0.13, 0.11, 0.13]} p={[0, -0.05, 0]}><Mt c={GOLD} m={0.8} /></B><C r1={0.01} r2={0.01} h={0.3} p={[0, 0.1, 0]}><Mt c={STEEL} m={0.8} /></C>
  {[0, 1, 2, 3].map(i => <B key={i} s={[0.01, 0.16, 0.01]} p={[Math.cos(i * Math.PI / 2 + 0.78) * 0.1, -0.17, Math.sin(i * Math.PI / 2 + 0.78) * 0.1]} r={[Math.sin(i * Math.PI / 2 + 0.78) * 0.5, 0, -Math.cos(i * Math.PI / 2 + 0.78) * 0.5]}><Mt c={STEEL} /></B>)}
  <Spin s={9} p={[0, 0.12, 0]}><B s={[0.6, 0.006, 0.04]}><Mt c={c} /></B></Spin><Spin s={-9} p={[0, 0.2, 0]}><B s={[0.6, 0.006, 0.04]}><Mt c={c} /></B></Spin>
  <B s={[0.12, 0.005, 0.08]} p={[0, 0.25, 0]}><Mt c="#203a78" /></B><S rad={0.012} p={[0, -0.05, 0.07]}><Glow c={a} i={2} /></S></group>
const Probe: FC<P> = ({ c, a }) => <group><B s={[0.14, 0.12, 0.14]}><Mt c={GOLD} m={0.9} r={0.35} /></B>
  <group position={[0, 0.12, 0]} rotation={[Math.PI, 0, 0]}><mesh><sphereGeometry args={[0.18, 28, 10, 0, TAU, 0, 0.6]} /><meshStandardMaterial color={WHITE} side={THREE.DoubleSide} /></mesh></group>
  <C r1={0.006} r2={0.006} h={0.45} p={[0.22, -0.03, 0]} r={[0, 0, Math.PI / 2]}><Mt c={STEEL} /></C><C r1={0.03} r2={0.03} h={0.08} p={[-0.13, -0.08, 0]} r={[0, 0, 0.5]}><Mt c={DARK} /></C>
  <S rad={0.015} p={[0.44, -0.03, 0]}><Glow c={a} i={2} /></S><B s={[0.01, 0.06, 0.14]} p={[0.071, 0, 0]}><Mt c={c} /></B></group>
const Satellite: FC<P> = ({ c, a }) => <group><B s={[0.14, 0.16, 0.14]}><Mt c={GOLD} m={0.9} r={0.35} /></B>{[-1, 1].map(s => <B key={s} s={[0.24, 0.12, 0.008]} p={[s * 0.21, 0, 0]}><Mt c="#203a78" m={0.5} r={0.2} /></B>)}
  <C r1={0.06} r2={0.0} h={0.06} p={[0, 0.11, 0]} r={[Math.PI, 0, 0]}><Mt c={WHITE} /></C><B s={[0.142, 0.03, 0.142]}><Mt c={c} /></B><S rad={0.015} p={[0, -0.09, 0]}><Glow c={a} i={2} /></S></group>
const Cubesat: FC<P> = ({ c, a }) => <group><B s={[0.12, 0.24, 0.12]}><Mt c={STEEL} m={0.8} r={0.3} /></B>{[-1, 1].map(s => <B key={s} s={[0.22, 0.2, 0.006]} p={[s * 0.17, 0, 0.06]}><Mt c="#203a78" m={0.5} r={0.2} /></B>)}
  <B s={[0.2, 0.006, 0.12]} p={[0, 0.13, 0]} r={[0.4, 0, 0]}><Mt c={WHITE} /></B><B s={[0.122, 0.04, 0.122]} p={[0, -0.06, 0]}><Mt c={c} /></B><S rad={0.01} p={[0, 0.08, 0.062]}><Glow c={a} i={2} /></S></group>
const Telescope: FC<P> = ({ c, a }) => <group><C r1={0.1} r2={0.1} h={0.45} r={[0.6, 0, 0]} p={[0, 0.05, 0]}><Mt c={WHITE} r={0.35} /></C>
  <T R={0.1} tube={0.012} p={[0, 0.23, 0.13]} r={[0.6 + Math.PI / 2, 0, 0]}><Mt c={c} m={0.6} /></T>
  {[-1, 1].map(s => <B key={s} s={[0.16, 0.35, 0.006]} p={[s * 0.2, 0.05, 0]} r={[0.6, 0, 0]}><Mt c="#203a78" m={0.5} r={0.2} /></B>)}
  <C r1={0.09} r2={0.09} h={0.005} p={[0, 0.235, 0.135]} r={[0.6 + Math.PI / 2, 0, 0]}><Glow c={a} i={0.8} /></C></group>
const Mirror: FC<P> = ({ a }) => <group rotation={[0.35, 0, 0]}>{[[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3 + Math.PI / 6) * 0.13, Math.sin(i * Math.PI / 3 + Math.PI / 6) * 0.13]),
  ...Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * (i % 2 ? 0.225 : 0.26), Math.sin(i * Math.PI / 6) * (i % 2 ? 0.225 : 0.26)])].slice(1).map(([x, y], i) =>
    <C key={i} r1={0.07} r2={0.07} h={0.02} seg={6} p={[x, y, 0]} r={[Math.PI / 2, Math.PI / 6, 0]}><Mt c={GOLD} m={1} r={0.12} e={0.12} /></C>)}
  <C r1={0.006} r2={0.006} h={0.3} p={[0, 0, 0.15]} r={[Math.PI / 2, 0, 0]}><Mt c={DARK} /></C><S rad={0.02} p={[0, 0, 0.3]}><Glow c={a} /></S></group>
const Station: FC<P> = ({ c, a }) => <group rotation={[0, 0, 0.15]}><C r1={0.06} r2={0.06} h={0.44} r={[0, 0, Math.PI / 2]}><Mt c={WHITE} /></C><C r1={0.07} r2={0.07} h={0.16} p={[0, 0, 0]}><Mt c={c} /></C>
  {[-0.18, 0.18].map(x => <B key={x} s={[0.06, 0.4, 0.006]} p={[x, 0, 0]}><Mt c="#203a78" m={0.5} r={0.2} /></B>)}<S rad={0.015} p={[0.24, 0, 0]}><Glow c={a} i={2} /></S></group>
const Tower: FC<P> = ({ c, a }) => <group><B s={[0.08, 0.6, 0.08]} p={[-0.12, 0, 0]}><Mt c={DARK} m={0.6} /></B>
  {[-1, 1].map(s => <B key={s} s={[0.18, 0.02, 0.02]} p={[-0.03, 0.12, s * 0.05]}><Mt c={STEEL} m={0.8} /></B>)}<C r1={0.045} r2={0.045} h={0.46} p={[0.05, 0.05, 0]}><Mt c={STEEL} m={0.85} r={0.25} /></C>
  <C r1={0.05} r2={0} h={0.12} p={[0.05, -0.24, 0]}><Glow c={a} i={2.5} /></C><B s={[0.092, 0.03, 0.092]} p={[0.05, 0.2, 0]}><Mt c={c} /></B></group>
const Astronaut: FC<P> = ({ c, a }) => <group><S rad={0.09} p={[0, 0.2, 0]}><Mt c={WHITE} /></S><S rad={0.065} p={[0, 0.2, 0.04]} sc={[1, 0.8, 0.6]}><Mt c={GOLD} m={1} r={0.1} /></S>
  <B s={[0.2, 0.22, 0.12]} p={[0, 0.02, 0]}><Mt c={WHITE} /></B><B s={[0.16, 0.18, 0.08]} p={[0, 0.03, -0.09]}><Mt c={STEEL} /></B>
  {[-1, 1].map(s => <group key={s}><C r1={0.035} r2={0.03} h={0.2} p={[s * 0.13, 0.0, 0]} r={[0, 0, s * 0.25]}><Mt c={WHITE} /></C><C r1={0.04} r2={0.035} h={0.2} p={[s * 0.05, -0.18, 0]}><Mt c={WHITE} /></C></group>)}
  <B s={[0.05, 0.03, 0.01]} p={[0.04, 0.08, 0.061]}><Mt c={c} e={0.4} /></B><S rad={0.01} p={[-0.05, 0.08, 0.062]}><Glow c={a} i={2} /></S></group>
const Habitat: FC<P> = ({ c, a }) => <group><S rad={0.22} p={[0, -0.12, 0]} sc={[1.2, 1, 1]}><Mt c={WHITE} r={0.6} /></S><B s={[0.7, 0.02, 0.5]} p={[0, -0.13, 0]}><Mt c="#8b8780" r={0.95} /></B>
  <C r1={0.06} r2={0.06} h={0.14} p={[0.24, -0.06, 0]} r={[0, 0, Math.PI / 2]}><Mt c={STEEL} /></C>{[0, 1, 2].map(i => <S key={i} rad={0.025} p={[-0.1 + i * 0.1, 0.0, 0.2]}><Glow c={a} /></S>)}
  <B s={[0.005, 0.18, 0.005]} p={[-0.25, -0.03, 0.1]}><Mt c={STEEL} /></B><B s={[0.08, 0.05, 0.003]} p={[-0.21, 0.03, 0.1]}><Mt c={c} /></B></group>
const Dome: FC<P> = ({ c, a }) => <group><mesh position={[0, -0.16, 0]}><sphereGeometry args={[0.26, 32, 12, 0, TAU, 0, Math.PI / 2]} /><Mt c="#9a948b" r={0.95} /></mesh>
  {Array.from({ length: 6 }, (_, i) => <T key={i} R={0.262} tube={0.006} p={[0, -0.16, 0]} arc={Math.PI} r={[0, i * Math.PI / 6, 0]}><Mt c={c} /></T>)}
  <B s={[0.1, 0.12, 0.08]} p={[0, -0.1, 0.24]}><Mt c={DARK} /></B><B s={[0.06, 0.08, 0.005]} p={[0, -0.1, 0.281]}><Glow c={a} i={1.4} /></B></group>
const Shuttlebus: FC<P> = ({ c, a }) => <group><B s={[0.42, 0.2, 0.2]} p={[0, 0.03, 0]}><Mt c={WHITE} r={0.3} /></B><B s={[0.44, 0.09, 0.205]} p={[0, 0.06, 0]}><Mt c="#2b3d57" m={0.4} r={0.15} /></B>
  {[-0.13, 0.13].flatMap(x => [-1, 1].map(s => <C key={`${x}${s}`} r1={0.045} r2={0.045} h={0.03} p={[x, -0.08, s * 0.1]} r={[Math.PI / 2, 0, 0]}><Mt c={DARK} r={0.8} /></C>))}
  <B s={[0.44, 0.02, 0.21]} p={[0, -0.05, 0]}><Mt c={c} /></B><C r1={0.04} r2={0.04} h={0.04} p={[0, 0.15, 0]}><Glow c={a} i={1.6} /></C></group>
const Truck: FC<P> = ({ c, a }) => <group><B s={[0.3, 0.18, 0.18]} p={[-0.06, 0.04, 0]}><Mt c={WHITE} /></B><B s={[0.12, 0.15, 0.18]} p={[0.17, 0.025, 0]}><Mt c={c} /></B><B s={[0.005, 0.06, 0.15]} p={[0.232, 0.06, 0]}><Glow c={a} i={1} /></B>
  {[-0.15, 0.0, 0.17].flatMap(x => [-1, 1].map(s => <C key={`${x}${s}`} r1={0.04} r2={0.04} h={0.03} p={[x, -0.07, s * 0.09]} r={[Math.PI / 2, 0, 0]}><Mt c={DARK} r={0.8} /></C>))}</group>
const Plane: FC<P> = ({ c, a }) => <group rotation={[0, 0.5, 0.05]}><B s={[0.7, 0.01, 0.07]}><Mt c={WHITE} /></B>{Array.from({ length: 10 }, (_, i) => <B key={i} s={[0.06, 0.005, 0.06]} p={[-0.3 + i * 0.066, 0.008, 0]}><Mt c="#203a78" e={0.1} r={0.2} /></B>)}
  <C r1={0.02} r2={0.015} h={0.32} p={[0, -0.02, 0.1]} r={[Math.PI / 2, 0, 0]}><Mt c={WHITE} /></C><B s={[0.2, 0.008, 0.04]} p={[0, -0.01, 0.25]}><Mt c={c} /></B>
  {[-0.2, 0.2].map(x => <Spin key={x} ax="z" s={12} p={[x, -0.02, -0.05]}><B s={[0.12, 0.006, 0.006]} r={[Math.PI / 2, 0, 0]}><Mt c={DARK} /></B></Spin>)}<S rad={0.01} p={[0.35, 0, 0]}><Glow c={a} i={2} /></S></group>
const Evtol: FC<P> = ({ c, a }) => <group><S rad={0.09} sc={[1.6, 0.8, 1]}><Mt c={WHITE} r={0.3} /></S><S rad={0.07} p={[0.06, 0.02, 0]} sc={[1, 0.7, 1.1]}><Mt c="#2b3d57" r={0.15} /></S>
  {[0, 1, 2, 3].map(i => { const x = Math.cos(i * Math.PI / 2 + 0.78) * 0.24, z = Math.sin(i * Math.PI / 2 + 0.78) * 0.24
    return <group key={i}><B s={[Math.abs(x) * 2, 0.01, 0.015]} p={[x / 2, 0.02, z / 2]} r={[0, -Math.atan2(z, x), 0]}><Mt c={c} /></B>
      <Spin s={10} p={[x, 0.05, z]}><B s={[0.16, 0.004, 0.02]}><Mt c={DARK} /></B></Spin><T R={0.08} tube={0.004} p={[x, 0.05, z]} r={[Math.PI / 2, 0, 0]}><Glow c={a} i={1.2} /></T></group> })}</group>
const Ship: FC<P> = ({ c, a }) => <group><mesh rotation={[0, 0, Math.PI]} position={[0, -0.1, 0]} scale={[1, 0.5, 0.35]}><cylinderGeometry args={[0.32, 0.18, 0.2, 4]} /><Mt c={c} /></mesh>
  {[-0.12, 0.02, 0.16].map((x, i) => <B key={x} s={[0.1, 0.07, 0.12]} p={[x, -0.02, 0]}><Mt c={[WHITE, a, '#d9c27a'][i]} /></B>)}
  {[-0.08, 0.1].map(x => <B key={x} s={[0.012, 0.26, 0.12]} p={[x, 0.17, 0]}><Mt c={WHITE} r={0.3} /></B>)}</group>
const Submarine: FC<P> = ({ c, a }) => <group><mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.08, 0.32, 8, 16]} /><Mt c={c} m={0.5} r={0.3} /></mesh>
  <B s={[0.08, 0.08, 0.04]} p={[0.02, 0.1, 0]}><Mt c={DARK} /></B><S rad={0.04} p={[0.24, 0, 0]}><Glow c={a} i={2} /></S><Spin ax="x" s={8} p={[-0.25, 0, 0]}><B s={[0.01, 0.12, 0.02]}><Mt c={STEEL} /></B></Spin>
  <Pts n={20} c="#bfe8ff" size={0.015} f={i => [-0.3 - (i % 5) * 0.02, 0.05 + i * 0.012, Math.sin(i) * 0.03]} /></group>
const Tractor: FC<P> = ({ c, a }) => <group><B s={[0.3, 0.06, 0.22]} p={[0, 0.0, 0]}><Mt c={c} /></B><B s={[0.12, 0.12, 0.12]} p={[0.06, 0.09, 0]}><Mt c={WHITE} /></B>
  {[-0.12, 0.12].flatMap(x => [-1, 1].map(s => <C key={`${x}${s}`} r1={0.06} r2={0.06} h={0.04} p={[x, -0.06, s * 0.13]} r={[Math.PI / 2, 0, 0]}><Mt c={DARK} r={0.8} /></C>))}
  <B s={[0.02, 0.06, 0.3]} p={[-0.18, -0.06, 0]}><Mt c={STEEL} /></B><C r1={0.004} r2={0.004} h={0.12} p={[-0.18, -0.15, 0]}><Glow c="#ff3b3b" i={3} /></C><S rad={0.02} p={[0.06, 0.17, 0]}><Glow c={a} /></S>
  {[-0.05, 0.05].map(z => <C key={z} r1={0.005} r2={0.025} h={0.05} p={[-0.24, -0.15, z]}><Mt c="#3f9b4f" /></C>)}</group>
const Humanoid: FC<P> = ({ c, a }) => <group><B s={[0.1, 0.08, 0.09]} p={[0, 0.25, 0]}><Mt c={WHITE} r={0.25} /></B><B s={[0.08, 0.02, 0.005]} p={[0, 0.255, 0.046]}><Glow c={a} i={2} /></B>
  <B s={[0.18, 0.2, 0.1]} p={[0, 0.08, 0]}><Mt c={WHITE} r={0.25} /></B><B s={[0.1, 0.06, 0.005]} p={[0, 0.1, 0.051]}><Mt c={c} e={0.3} /></B>
  {[-1, 1].map(s => <group key={s}><C r1={0.025} r2={0.02} h={0.2} p={[s * 0.12, 0.05, 0]} r={[0, 0, s * 0.12]}><Mt c={DARK} m={0.6} /></C><C r1={0.03} r2={0.025} h={0.24} p={[s * 0.05, -0.15, 0]}><Mt c={DARK} m={0.6} /></C></group>)}
  <B s={[0.1, 0.08, 0.08]} p={[0.16, -0.08, 0.04]}><Mt c={a} e={0.3} /></B></group>
const RobotArm: FC<P> = ({ c, a }) => <group position={[-0.08, -0.2, 0]}><C r1={0.1} r2={0.12} h={0.06}><Mt c={DARK} m={0.6} /></C>
  <Spin s={0.4}><group rotation={[0, 0, -0.4]}><C r1={0.035} r2={0.035} h={0.3} p={[0, 0.15, 0]}><Mt c={c} /></C><S rad={0.045} p={[0, 0.3, 0]}><Mt c={STEEL} m={0.8} /></S>
    <group position={[0, 0.3, 0]} rotation={[0, 0, 1.4]}><C r1={0.03} r2={0.03} h={0.24} p={[0, 0.12, 0]}><Mt c={c} /></C><B s={[0.04, 0.05, 0.04]} p={[0, 0.26, 0]}><Mt c={STEEL} /></B><S rad={0.012} p={[0, 0.3, 0]}><Glow c={a} i={2.5} /></S></group></group></Spin></group>
const City: FC<P> = ({ c, a }) => <group><B s={[0.56, 0.02, 0.4]} p={[0, -0.2, 0]}><Mt c={DARK} /></B>
  {Array.from({ length: 11 }, (_, i) => { const r = rnd(i + 3), h = 0.1 + r() * 0.3, x = -0.22 + (i % 4) * 0.15 + r() * 0.03, z = -0.13 + Math.floor(i / 4) * 0.13
    return <group key={i}><B s={[0.08, h, 0.08]} p={[x, -0.19 + h / 2, z]}><Mt c={i % 3 ? '#cfd8e3' : c} r={0.3} /></B><B s={[0.082, 0.01, 0.082]} p={[x, -0.19 + h * 0.7, z]}><Glow c={a} i={1.2} /></B></group> })}
  <Line c={a} pts={[[-0.25, 0.15, 0], [0, 0.22, 0], [0, 0.22, 0], [0.25, 0.12, 0]]} /></group>
const Go: FC<P> = ({ c }) => <group rotation={[0.55, 0, 0]}><B s={[0.46, 0.06, 0.46]}><Mt c="#d6a96b" r={0.7} /></B>
  <Line c="#3b2a14" pts={Array.from({ length: 9 }, (_, i) => -0.2 + i * 0.05).flatMap(v => [[v, 0.031, -0.2], [v, 0.031, 0.2], [-0.2, 0.031, v], [0.2, 0.031, v]] as V3[])} o={0.9} />
  {Array.from({ length: 13 }, (_, i) => { const r = rnd(i + 11); return <S key={i} rad={0.02} p={[-0.2 + Math.floor(r() * 9) * 0.05, 0.04, -0.2 + Math.floor(r() * 9) * 0.05]} sc={[1, 0.45, 1]}><Mt c={i % 2 ? '#141414' : '#f4f4f0'} r={0.25} /></S> })}
  <S rad={0.022} p={[0.05, 0.045, -0.05]} sc={[1, 0.45, 1]}><Mt c={c} e={0.6} /></S></group>
const Helmet: FC<P> = ({ c, a }) => <group><mesh><sphereGeometry args={[0.18, 28, 14, 0, TAU, 0, Math.PI / 2]} /><Mt c={c} r={0.4} /></mesh><C r1={0.23} r2={0.23} h={0.015} seg={32}><Mt c={c} /></C>
  <C r1={0.035} r2={0.045} h={0.05} p={[0, 0.1, 0.13]} r={[Math.PI / 2 - 0.6, 0, 0]}><Mt c={STEEL} m={0.8} /></C><C r1={0.03} r2={0.03} h={0.01} p={[0, 0.12, 0.155]} r={[Math.PI / 2 - 0.6, 0, 0]}><Glow c={a} i={3} /></C>
  <C r1={0.02} r2={0.14} h={0.4} p={[0, 0.07, 0.38]} r={[Math.PI / 2 - 0.15, 0, 0]}><meshBasicMaterial color={a} transparent opacity={0.12} depthWrite={false} /></C></group>
const Tree: FC<P> = ({ c, a }) => <group><C r1={0.025} r2={0.04} h={0.3} p={[0, -0.12, 0]}><Mt c="#6b4a2b" r={0.9} /></C>
  {[[0, 0.12, 0, 0.14], [0.1, 0.06, 0.05, 0.1], [-0.1, 0.07, -0.03, 0.11], [0.02, 0.2, -0.04, 0.09]].map(([x, y, z, r], i) => <S key={i} rad={r} p={[x, y, z]}><Mt c={i % 2 ? '#4f9a52' : c} r={0.85} /></S>)}
  <B s={[0.6, 0.02, 0.4]} p={[0, -0.27, 0]}><Mt c="#c9a36a" r={0.95} /></B>{[-0.22, 0.2].map(x => <C key={x} r1={0.01} r2={0.03} h={0.06} p={[x, -0.24, 0.1]}><Mt c="#4f9a52" /></C>)}<S rad={0.02} p={[0.2, 0.25, 0]}><Glow c={a} /></S></group>
const Wheat: FC<P> = ({ c, a }) => <group><B s={[0.4, 0.04, 0.3]} p={[0, -0.24, 0]}><Mt c="#6b4a2b" r={0.95} /></B>
  {Array.from({ length: 9 }, (_, i) => { const x = -0.14 + (i % 3) * 0.14, z = -0.08 + Math.floor(i / 3) * 0.08, r = rnd(i + 5)()
    return <group key={i} position={[x, -0.22, z]} rotation={[0, 0, (r - 0.5) * 0.3]}><C r1={0.004} r2={0.006} h={0.32} p={[0, 0.16, 0]}><Mt c="#b8a14a" /></C>
      <S rad={0.025} p={[0, 0.34, 0]} sc={[0.8, 2.2, 0.8]}><Mt c={i === 4 ? c : '#d9b54a'} e={i === 4 ? 0.4 : 0.1} /></S></group> })}<S rad={0.015} p={[0, 0.25, 0]}><Glow c={a} /></S></group>
const Plant: FC<P> = ({ c, a }) => <group><C r1={0.12} r2={0.09} h={0.14} p={[0, -0.18, 0]}><Glass o={0.4} /></C><C r1={0.11} r2={0.08} h={0.08} p={[0, -0.21, 0]}><Mt c={a} e={0.4} t={0.7} /></C>
  {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.cos(i * 0.9) * 0.06, -0.02 + (i % 3) * 0.04, Math.sin(i * 0.9) * 0.06]} rotation={[0.6 * Math.sin(i), i * 0.9, 0.8]} scale={[0.6, 1.6, 0.15]}>
    <sphereGeometry args={[0.06, 12, 8]} /><Mt c={i % 2 ? '#3f9b4f' : c} r={0.6} /></mesh>)}<T R={0.2} tube={0.004} p={[0, 0.15, 0]} r={[Math.PI / 2, 0, 0]}><Glow c={a} /></T></group>

/* ---------- vivant, médecine, corps ---------- */
const DNA: FC<P> = ({ c, a }) => <Spin s={0.5}><group position={[0, -0.27, 0]}>{Array.from({ length: 16 }, (_, i) => { const t = i * 0.55, y = i * 0.036
  return <group key={i} position={[0, y, 0]}><S rad={0.025} p={[Math.cos(t) * 0.11, 0, Math.sin(t) * 0.11]}><Glow c={c} i={1.3} /></S><S rad={0.025} p={[-Math.cos(t) * 0.11, 0, -Math.sin(t) * 0.11]}><Glow c={a} i={1.3} /></S>
    <C r1={0.006} r2={0.006} h={0.22} r={[0, -t, Math.PI / 2]}><Mt c={WHITE} t={0.6} /></C></group> })}</group></Spin>
const Cell: FC<P> = ({ c, a }) => { const g = useRef<THREE.Mesh>(null); useFrame(({ clock }) => { if (g.current) g.current.scale.setScalar(1 + 0.05 * Math.sin(clock.elapsedTime * 1.6)) })
  return <group><mesh ref={g}><sphereGeometry args={[0.24, 32, 20]} /><Mt c={a} e={0.3} t={0.35} r={0.15} /></mesh><S rad={0.09} p={[0.04, 0.02, 0]}><Mt c={c} e={0.5} /></S>
    {Array.from({ length: 8 }, (_, i) => <S key={i} rad={0.02} p={[Math.cos(i * 0.8) * 0.15, Math.sin(i * 1.7) * 0.12, Math.sin(i * 0.8) * 0.15]}><Mt c={WHITE} e={0.4} /></S>)}</group> }
const TCell: FC<P> = ({ c, a }) => <group><S rad={0.14}><Mt c={c} e={0.3} r={0.4} /></S>
  {Array.from({ length: 14 }, (_, i) => { const th = Math.acos(1 - 2 * (i + 0.5) / 14), ph = i * 2.4; const d = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph))
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), e = new THREE.Euler().setFromQuaternion(q)
    return <group key={i} position={d.clone().multiplyScalar(0.17).toArray() as V3} rotation={[e.x, e.y, e.z]}><C r1={0.008} r2={0.008} h={0.07}><Mt c={WHITE} /></C><mesh position={[0, 0.04, 0]}><torusGeometry args={[0.02, 0.008, 6, 12, Math.PI]} /><Glow c={a} /></mesh></group> })}
  <S rad={0.06} p={[0.28, -0.12, 0]}><Mt c="#7d5ba6" r={0.8} /></S></group>
const Protein: FC<P> = ({ c }) => { const pts = useMemo(() => { const r = rnd(7); return Array.from({ length: 18 }, (_, i) => [Math.sin(i * 1.1) * 0.16 + (r() - 0.5) * 0.08, -0.22 + i * 0.026, Math.cos(i * 1.7) * 0.15] as V3) }, [])
  return <Spin s={0.4}><Tube pts={pts} r={0.022} c={c} e={0.4} /><Tube pts={pts.map(([x, y, z]) => [x * -0.8, y * 0.9, z * 0.7] as V3)} r={0.016} c="#f2d06b" e={0.4} /></Spin> }
const Brain: FC<P> = ({ c, a }) => <group>{[-1, 1].map(s => <S key={s} rad={0.15} p={[s * 0.075, 0.03, 0]} sc={[0.8, 0.85, 1.15]}><Mt c="#e7b5b8" r={0.6} e={0.05} /></S>)}
  {Array.from({ length: 10 }, (_, i) => <T key={i} R={0.1 + (i % 3) * 0.025} tube={0.008} p={[(i % 2 ? 1 : -1) * 0.08, 0.04, -0.08 + (i % 5) * 0.04]} r={[0, Math.PI / 2, i]} arc={2.2}><Mt c="#d79ca2" /></T>)}
  <C r1={0.03} r2={0.02} h={0.14} p={[0, -0.14, -0.03]}><Mt c="#d79ca2" /></C>
  <Pts n={40} c={a} size={0.02} f={i => [Math.cos(i * 2.1) * 0.17, 0.02 + Math.sin(i * 1.3) * 0.12, Math.sin(i * 2.1) * 0.2]} /><B s={[0.06, 0.02, 0.04]} p={[0.0, 0.2, 0.02]}><Mt c={c} e={0.5} /></B></group>
const Heart: FC<P> = ({ c, a }) => { const g = useRef<THREE.Group>(null); useFrame(({ clock }) => { if (g.current) g.current.scale.setScalar(1 + 0.06 * Math.max(0, Math.sin(clock.elapsedTime * 5))) })
  return <group ref={g}><S rad={0.11} p={[-0.07, 0.06, 0]}><Mt c="#c2414b" r={0.4} e={0.15} /></S><S rad={0.11} p={[0.07, 0.06, 0]}><Mt c="#c2414b" r={0.4} e={0.15} /></S>
    <C r1={0.17} r2={0} h={0.24} p={[0, -0.1, 0]} r={[0, 0.78, 0]} seg={24}><Mt c="#c2414b" r={0.4} e={0.15} /></C>
    <B s={[0.16, 0.12, 0.01]} p={[0.06, 0.0, 0.12]} r={[0, 0.3, 0.2]}><Mt c={c} e={0.4} t={0.85} /></B><Pts n={24} c={a} f={i => [Math.cos(i) * 0.2, Math.sin(i * 1.4) * 0.2, 0.12]} /></group> }
const Kidney: FC<P> = ({ c, a }) => <group><T R={0.12} tube={0.08} arc={4.2} r={[0, 0, 1.1]}><Mt c="#a8545a" r={0.5} /></T><B s={[0.12, 0.18, 0.06]} p={[0.2, 0, 0.06]}><Mt c={STEEL} m={0.8} r={0.25} /></B>
  {Array.from({ length: 6 }, (_, i) => <B key={i} s={[0.1, 0.005, 0.005]} p={[0.2, -0.07 + i * 0.03, 0.095]}><Glow c={a} i={1.4} /></B>)}<C r1={0.012} r2={0.012} h={0.2} p={[0.12, 0.12, 0.03]} r={[0, 0, 1]}><Mt c={c} /></C></group>
const Eye: FC<P> = ({ c, a }) => <group rotation={[0, -0.3, 0]}><S rad={0.18}><Mt c="#f4f1ec" r={0.3} /></S><C r1={0.09} r2={0.09} h={0.02} p={[0, 0, 0.17]} r={[Math.PI / 2, 0, 0]}><Mt c={c} e={0.3} /></C>
  <C r1={0.04} r2={0.04} h={0.025} p={[0, 0, 0.175]} r={[Math.PI / 2, 0, 0]}><Mt c="#111" /></C><mesh position={[0, 0, 0.1]}><sphereGeometry args={[0.12, 24, 12, 0, TAU, 0, 0.8]} /><Glass c="#cfefff" o={0.35} /></mesh>
  <S rad={0.015} p={[0.03, 0.03, 0.2]}><Glow c={a} i={2} /></S></group>
const Hand: FC<P> = ({ c, a }) => <group><B s={[0.5, 0.42, 0.04]} p={[0, 0, -0.04]}><Mt c="#8a6a4a" r={0.95} /></B>
  <group><B s={[0.14, 0.15, 0.01]} p={[0, -0.04, 0]}><Mt c={c} e={0.3} r={0.9} /></B>{[-0.05, -0.017, 0.017, 0.05].map((x, i) => <B key={x} s={[0.026, 0.12 + (i === 1 || i === 2 ? 0.02 : 0), 0.01]} p={[x, 0.1, 0]}><Mt c={c} e={0.3} r={0.9} /></B>)}
    <B s={[0.026, 0.09, 0.01]} p={[0.1, -0.02, 0]} r={[0, 0, -0.8]}><Mt c={c} e={0.3} r={0.9} /></B></group>
  <Pts n={120} c={a} size={0.012} f={i => { const r = rnd(i + 1); return [(r() - 0.5) * 0.3, (r() - 0.5) * 0.36, 0.005] }} /></group>
const Footprint: FC<P> = ({ c, a }) => <group rotation={[0.9, 0, 0]}><B s={[0.5, 0.04, 0.4]}><Mt c="#e9e0cb" r={0.95} /></B>
  {[[-0.09, -0.06, 0.3], [0.09, 0.08, -0.2]].map(([x, z, r], k) => <group key={k} position={[x, 0.021, z]} rotation={[0, r, 0]}><S rad={0.05} sc={[0.8, 0.12, 1.6]}><Mt c={k ? c : '#a89a7c'} /></S>
    {Array.from({ length: 5 }, (_, i) => <S key={i} rad={0.012} p={[-0.03 + i * 0.015, 0, -0.1 - Math.abs(2 - i) * -0.005]} sc={[1, 0.3, 1]}><Mt c={k ? c : '#a89a7c'} /></S>)}</group>)}<S rad={0.012} p={[0.2, 0.03, -0.15]}><Glow c={a} /></S></group>
const Skull: FC<P> = ({ c, a }) => <group><S rad={0.15} p={[0, 0.06, 0]} sc={[0.9, 0.85, 1.1]}><Mt c="#e4d8bf" r={0.85} /></S><B s={[0.16, 0.08, 0.12]} p={[0, -0.05, 0.08]}><Mt c="#e4d8bf" r={0.85} /></B>
  {[-1, 1].map(s => <S key={s} rad={0.035} p={[s * 0.05, 0.03, 0.14]}><Mt c="#2b241c" /></S>)}<C r1={0.012} r2={0.012} h={0.5} p={[0, -0.2, 0]} r={[0, 0, Math.PI / 2]}><Mt c="#e4d8bf" r={0.9} /></C>
  <B s={[0.5, 0.01, 0.3]} p={[0, -0.21, 0]}><Mt c={c} r={0.9} /></B><Pts n={16} c={a} size={0.02} f={i => [Math.cos(i) * 0.25, -0.2, Math.sin(i) * 0.12]} /></group>
const Mosquito: FC<P> = ({ c, a }) => <group><mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.025, 0.2, 6, 10]} /><Mt c="#4a3b2a" /></mesh><S rad={0.035} p={[0.14, 0.01, 0]}><Mt c="#4a3b2a" /></S>
  <C r1={0.003} r2={0.003} h={0.12} p={[0.22, -0.02, 0]} r={[0, 0, 1.2]}><Mt c={DARK} /></C>{[-1, 1].map(s => <mesh key={s} position={[0.02, 0.05, s * 0.1]} rotation={[s * 0.4, 0, 0]} scale={[1, 0.05, 2.2]}><sphereGeometry args={[0.05, 12, 8]} /><Glass c="#ffffff" o={0.4} /></mesh>)}
  {[-1, 1].flatMap(s => [-0.06, 0, 0.06].map(x => <C key={`${s}${x}`} r1={0.003} r2={0.003} h={0.2} p={[x, -0.08, s * 0.07]} r={[s * 0.7, 0, 0]}><Mt c={DARK} /></C>))}
  <T R={0.3} tube={0.008} r={[Math.PI / 2, 0, 0]}><Glow c={c} /></T><S rad={0.06} p={[0, -0.25, 0]}><Mt c={a} e={0.4} t={0.6} /></S></group>
const Fly: FC<P> = ({ c, a }) => <group><Brain c={c} a={a} /><Line c={a} o={0.5} pts={Array.from({ length: 30 }, (_, i) => { const r = rnd(i + 2); return [(r() - 0.5) * 0.4, (r() - 0.5) * 0.3, (r() - 0.5) * 0.4] as V3 })} /></group>
const Whale: FC<P> = ({ c, a }) => <group rotation={[0, 0.3, 0]}><S rad={0.12} sc={[2.3, 1, 1]}><Mt c="#4b5563" r={0.6} /></S><B s={[0.12, 0.12, 0.19]} p={[0.2, 0.02, 0]}><Mt c="#4b5563" r={0.6} /></B>
  <mesh position={[-0.3, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.2]}><coneGeometry args={[0.1, 0.12, 3]} /><Mt c="#4b5563" /></mesh>
  {[0.25, 0.33, 0.41].map((r, i) => <T key={r} R={r} tube={0.005} p={[0.18, 0.02, 0]} r={[0, Math.PI / 2, 0]} arc={1} ><Glow c={i ? a : c} /></T>)}</group>

/* ---------- astronomie et physique ---------- */
const Planet: FC<P> = ({ c, a }) => <group><Spin s={0.3}><S rad={0.22}><Mt c="#c8b9a6" r={0.85} e={0.05} /></S><S rad={0.09} p={[0.06, 0.02, 0.15]} sc={[1.3, 1, 0.5]}><Mt c="#f3ece3" r={0.7} /></S></Spin>
  <S rad={0.235}><meshBasicMaterial color={a} transparent opacity={0.15} side={THREE.BackSide} /></S><S rad={0.03} p={[0.32, 0.12, 0]}><Mt c={c} /></S></group>
const Saturn: FC<P> = ({ c, a }) => <group rotation={[0.4, 0, 0.3]}><Spin s={0.3}><S rad={0.16}><Mt c="#d9c18e" r={0.7} /></S></Spin><mesh rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[0.2, 0.32, 64]} /><meshStandardMaterial color="#cdb98f" side={THREE.DoubleSide} transparent opacity={0.8} /></mesh>
  <S rad={0.02} p={[0.36, 0.05, 0]}><Mt c={c} /></S><S rad={0.012} p={[0.3, 0.12, 0.1]}><Glow c={a} /></S></group>
const Moon: FC<P> = ({ c, a }) => <group><Spin s={0.25}><S rad={0.22}><Mt c="#b8b6b0" r={0.95} /></S>{Array.from({ length: 7 }, (_, i) => { const r = rnd(i + 9); const th = r() * Math.PI, ph = r() * TAU
  return <S key={i} rad={0.02 + r() * 0.03} p={[0.215 * Math.sin(th) * Math.cos(ph), 0.215 * Math.cos(th), 0.215 * Math.sin(th) * Math.sin(ph)]}><Mt c="#8d8a83" r={0.95} /></S> })}</Spin>
  <S rad={0.04} p={[0, -0.2, 0.08]}><Mt c={a} e={0.8} /></S><C r1={0.01} r2={0.01} h={0.5} p={[0, 0.25, 0.22]} r={[0.5, 0, 0]}><Glow c={c} /></C></group>
const Globe: FC<P> = ({ c, a }) => <group rotation={[0, 0, 0.4]}><Spin s={0.3}><S rad={0.2}><Mt c="#2d6fb3" r={0.4} /></S>
  {Array.from({ length: 6 }, (_, i) => <S key={i} rad={0.07} p={[0.18 * Math.cos(i * 1.1), 0.18 * Math.sin(i * 0.7), 0.18 * Math.sin(i * 1.1)]} sc={[1, 0.6, 0.4]}><Mt c="#4d9a52" r={0.8} /></S>)}
  <S rad={0.06} p={[0, 0.17, 0]} sc={[1.3, 0.4, 1.3]}><Mt c={WHITE} /></S></Spin><T R={0.28} tube={0.006} r={[Math.PI / 2, 0, 0]}><Glow c={a} /></T>
  <Spin s={1.2}><S rad={0.02} p={[0.28, 0, 0]}><Glow c={c} i={2.5} /></S></Spin></group>
const Comet: FC<P> = ({ c, a }) => <group rotation={[0, 0, 0.3]}><mesh><dodecahedronGeometry args={[0.1, 1]} /><Mt c="#3d3a36" r={0.95} /></mesh><S rad={0.06} p={[0.07, 0.05, 0]}><Mt c="#3d3a36" r={0.95} /></S>
  <C r1={0.12} r2={0.01} h={0.5} p={[-0.3, 0, 0]} r={[0, 0, Math.PI / 2]}><meshBasicMaterial color={a} transparent opacity={0.25} depthWrite={false} /></C>
  <Pts n={60} c={a} size={0.015} f={i => [-0.05 - i * 0.008, Math.sin(i) * 0.06, Math.cos(i * 1.3) * 0.06]} /><Lander c={c} a={a} /></group>
const Asteroid: FC<P> = ({ c, a }) => { const geo = useMemo(() => { const g = new THREE.IcosahedronGeometry(0.16, 2), p = g.attributes.position, r = rnd(4)
    for (let i = 0; i < p.count; i++) { const k = 0.82 + r() * 0.3; p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.9, p.getZ(i) * k) } g.computeVertexNormals(); return g }, [])
  return <group><Spin s={0.4}><mesh geometry={geo}><Mt c="#6b655c" r={0.95} /></mesh></Spin><S rad={0.05} p={[0.3, 0.12, 0]}><Mt c="#5a554e" r={0.95} /></S>
    <C r1={0.0} r2={0.015} h={0.2} p={[-0.22, -0.14, 0.05]} r={[0, 0, 1.1]}><Glow c={a} i={2} /></C><T R={0.31} tube={0.004} r={[Math.PI / 2, 0, 0.2]}><Glow c={c} /></T></group> }
const Cigar: FC<P> = ({ c, a }) => <group rotation={[0.3, 0, 0.5]}><Spin ax="x" s={0.6}><S rad={0.06} sc={[5, 1, 1.2]}><Mt c="#8a5a3c" r={0.9} /></S></Spin>
  <Line c={a} o={0.6} pts={[[-0.4, -0.3, 0], [-0.1, -0.05, 0], [-0.1, -0.05, 0], [0.4, -0.25, 0]]} /><S rad={0.04} p={[0, -0.32, 0]}><Glow c={c} i={2.5} /></S></group>
const Binary: FC<P> = ({ c, a }) => <group><Spin s={1}><S rad={0.08} p={[0.1, 0, 0]}><Glow c="#ffcf6a" i={2} /></S><S rad={0.055} p={[-0.14, 0, 0]}><Glow c="#ff7b4a" i={2} /></S></Spin>
  <Spin s={0.35}><S rad={0.04} p={[0.3, 0, 0]}><Mt c={c} r={0.7} /></S></Spin><T R={0.3} tube={0.003} r={[Math.PI / 2, 0, 0]}><Glow c={a} i={0.8} /></T></group>
const Blackhole: FC<P> = ({ a }) => <group rotation={[0.35, 0, 0]}><S rad={0.11}><meshBasicMaterial color="#000" /></S>
  <Spin s={1.2}><mesh rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[0.13, 0.3, 64]} /><meshBasicMaterial color="#ff9a3c" side={THREE.DoubleSide} transparent opacity={0.85} toneMapped={false} /></mesh></Spin>
  <T R={0.135} tube={0.012}><meshBasicMaterial color="#ffd27a" toneMapped={false} /></T><T R={0.32} tube={0.003} r={[Math.PI / 2, 0, 0]}><Glow c={a} i={0.8} /></T></group>
const Galaxy: FC<P> = ({ c, a }) => <Spin s={0.25}><group rotation={[0.9, 0, 0]}><Pts n={600} c={a} size={0.012} f={i => { const arm = i % 2, t = (i / 600) * 9, r = 0.02 + t * 0.03, ang = t + arm * Math.PI, j = rnd(i + 1)
  return [Math.cos(ang) * r + (j() - 0.5) * 0.04, (j() - 0.5) * 0.02, Math.sin(ang) * r + (j() - 0.5) * 0.04] }} /><S rad={0.05}><Glow c="#fff1c2" i={2} /></S>
  <Pts n={200} c={c} size={0.018} f={i => { const j = rnd(i + 99); const r = j() * 0.3, t = j() * TAU; return [Math.cos(t) * r, (j() - 0.5) * 0.03, Math.sin(t) * r] }} /></group></Spin>
const Wave: FC<P> = ({ c, a }) => { const g = useMemo(() => new THREE.PlaneGeometry(0.6, 0.6, 30, 30), []), m = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { const p = g.attributes.position, t = clock.elapsedTime * 2; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) + 0.02; p.setZ(i, Math.sin(r * 30 - t) * 0.03 / (1 + r * 6) - 0.08 / (r * 12 + 1)) } p.needsUpdate = true })
  return <group rotation={[-1.1, 0, 0]}><mesh ref={m} geometry={g}><meshStandardMaterial color={c} wireframe emissive={a} emissiveIntensity={0.7} /></mesh>
    <Spin ax="z" s={2}><S rad={0.035} p={[0.06, 0, 0.02]}><meshBasicMaterial color="#000" /></S><S rad={0.03} p={[-0.06, 0, 0.02]}><meshBasicMaterial color="#000" /></S></Spin></group> }
const Pulsar: FC<P> = ({ c, a }) => <group><S rad={0.07}><Glow c={a} i={2} /></S><Spin s={3} r={[0, 0, 0.4]}><C r1={0.0} r2={0.08} h={0.5} p={[0, 0.25, 0]}><meshBasicMaterial color={a} transparent opacity={0.3} depthWrite={false} /></C>
  <C r1={0.08} r2={0.0} h={0.5} p={[0, -0.25, 0]}><meshBasicMaterial color={a} transparent opacity={0.3} depthWrite={false} /></C></Spin>
  {[0.14, 0.2, 0.26].map(r => <T key={r} R={r} tube={0.004} r={[Math.PI / 2, 0, 0]}><Glow c={c} i={1} /></T>)}</group>
const Magnetar: FC<P> = ({ c, a }) => <group><Pulsar c={c} a={a} />{Array.from({ length: 6 }, (_, i) => <T key={i} R={0.16} tube={0.004} arc={Math.PI * 1.3} r={[0, i * Math.PI / 6, Math.PI * 0.85]}><Glow c={c} i={1.4} /></T>)}
  <B s={[0.6, 0.008, 0.008]} p={[0, 0.3, 0]} r={[0, 0, 0.2]}><Glow c="#ff4fd8" i={2.5} /></B></group>
const Exoplanet: FC<P> = ({ c, a }) => <group><S rad={0.13} p={[-0.14, 0.04, -0.1]}><Glow c="#ff9a4a" i={1.6} /></S><Spin s={0.5}><S rad={0.07} p={[0.22, 0, 0.08]}><Mt c={c} r={0.6} /></S><S rad={0.08} p={[0.22, 0, 0.08]}><meshBasicMaterial color={a} transparent opacity={0.25} /></S></Spin>
  <T R={0.24} tube={0.003} r={[Math.PI / 2, 0, 0]} p={[-0.0, 0, 0]}><Glow c={a} i={0.7} /></T><B s={[0.3, 0.004, 0.004]} p={[0.15, 0.22, 0]}><meshBasicMaterial color="#fff" /></B></group>
const Ring: FC<P> = ({ c, a }) => <group rotation={[0.5, 0, 0]}><T R={0.25} tube={0.035}><Mt c={STEEL} m={0.8} r={0.3} /></T>
  <Spin ax="z" s={3}><S rad={0.025} p={[0.25, 0, 0]}><Glow c={a} i={3} /></S></Spin><Spin ax="z" s={-3}><S rad={0.025} p={[-0.25, 0, 0]}><Glow c={c} i={3} /></S></Spin>
  {[0, 1, 2, 3].map(i => <B key={i} s={[0.1, 0.1, 0.1]} p={[Math.cos(i * Math.PI / 2) * 0.25, Math.sin(i * Math.PI / 2) * 0.25, 0]}><Mt c={i % 2 ? c : '#3a5a8a'} m={0.5} /></B>)}</group>
const Collision: FC<P> = ({ c, a }) => <group><S rad={0.04}><Glow c="#fff7d0" i={3} /></S>
  <Line c={a} pts={Array.from({ length: 24 }, (_, i) => { const th = Math.acos(1 - 2 * (i + 0.5) / 24), ph = i * 2.4, r = 0.18 + (i % 4) * 0.04; return [[0, 0, 0], [Math.sin(th) * Math.cos(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.sin(ph) * r]] as V3[] }).flat()} />
  {[0, 1].map(i => <Line key={i} c={i ? c : '#ffd27a'} pts={[[0, 0, 0], [i ? 0.3 : -0.3, i ? 0.15 : -0.1, 0]]} o={1} />)}<T R={0.3} tube={0.008} r={[Math.PI / 2, 0, 0]}><Mt c={STEEL} m={0.8} /></T></group>
const Lattice: FC<P> = ({ c, a }) => { const hex = (z: number, rot: number, col: string) => <group position={[0, 0, z]} rotation={[0, 0, rot]}>
  <Line c={col} o={0.9} pts={Array.from({ length: 49 }, (_, k) => { const i = k % 7 - 3, j = Math.floor(k / 7) - 3, x = (i + (j % 2) * 0.5) * 0.08, y = j * 0.07
    return [[x, y, 0], [x + 0.08, y, 0], [x, y, 0], [x + 0.04, y + 0.07, 0]] as V3[] }).flat()} /></group>
  return <group rotation={[-0.9, 0, 0]}>{hex(0, 0, '#9aa3b5')}{hex(0.06, 0.019, c)}<Spin ax="z" s={1.2}><S rad={0.02} p={[0.12, 0, 0.03]}><Glow c={a} i={3} /></S><S rad={0.02} p={[-0.12, 0, 0.03]}><Glow c={a} i={3} /></S></Spin></group> }
const Cloak: FC<P> = ({ c, a }) => <group rotation={[-1.2, 0, 0]}>{Array.from({ length: 6 }, (_, i) => <C key={i} r1={0.06 + i * 0.04} r2={0.06 + i * 0.04} h={0.12} seg={40}>
  <meshStandardMaterial color={i % 2 ? c : a} wireframe transparent opacity={0.5 + i * 0.07} /></C>)}<C r1={0.05} r2={0.05} h={0.12}><Mt c={GOLD} m={1} r={0.2} t={0.25} /></C>
  {[-0.14, -0.07, 0, 0.07, 0.14].map(z => <Line key={z} c="#ff5a5a" o={0.7} pts={[[-0.4, z, 0.0], [-0.06, z * 1.4, 0.0], [-0.06, z * 1.4, 0.0], [0.06, z * 1.4, 0.0], [0.06, z * 1.4, 0.0], [0.4, z, 0.0]]} />)}</group>
const Neural: FC<P> = ({ c, a }) => { const L = [3, 5, 5, 2], X = [-0.24, -0.08, 0.08, 0.24]
  const nodes = L.flatMap((n, l) => Array.from({ length: n }, (_, i) => [X[l], (i - (n - 1) / 2) * 0.1, 0] as V3))
  const segs: V3[] = []; let o = 0; L.forEach((n, l) => { if (l < 3) for (let i = 0; i < n; i++) for (let j = 0; j < L[l + 1]; j++) segs.push(nodes[o + i], nodes[o + n + j]); o += n })
  return <group><Line c={a} pts={segs} o={0.35} />{nodes.map((p, i) => <S key={i} rad={0.025} p={p}><Glow c={i % 3 ? c : a} i={1.6} /></S>)}</group> }
const Attention: FC<P> = ({ c, a }) => <group rotation={[0.6, 0, 0]}>{Array.from({ length: 36 }, (_, i) => { const x = i % 6, y = Math.floor(i / 6), h = 0.02 + Math.exp(-Math.abs(x - y) * 0.8) * 0.18
  return <B key={i} s={[0.06, h, 0.06]} p={[(x - 2.5) * 0.075, h / 2, (y - 2.5) * 0.075]}><Mt c={h > 0.1 ? a : c} e={h} r={0.3} /></B> })}</group>
const Duo: FC<P> = ({ c, a }) => <group>{[-1, 1].map(s => <group key={s} position={[s * 0.15, 0, 0]}><B s={[0.2, 0.2, 0.2]} r={[0.3, s * 0.4, 0]}><Mt c={s < 0 ? c : '#5a5f6a'} r={0.4} /></B>
  <B s={[0.12, 0.12, 0.01]} p={[0, 0, 0.11]} r={[0.3, s * 0.4, 0]}><Glow c={s < 0 ? a : '#ff6b6b'} i={1.2} /></B></group>)}<Spin ax="z" s={2}><T R={0.09} tube={0.006} r={[0, 0, 0]}><Glow c={a} /></T></Spin></group>
const Detector: FC<P> = ({ c, a }) => <group><S rad={0.22}><Mt c={a} e={0.25} t={0.3} r={0.1} /></S>
  {Array.from({ length: 60 }, (_, i) => { const th = Math.acos(1 - 2 * (i + 0.5) / 60), ph = i * 2.4; return <S key={i} rad={0.018} p={[0.23 * Math.sin(th) * Math.cos(ph), 0.23 * Math.cos(th), 0.23 * Math.sin(th) * Math.sin(ph)]}><Mt c={GOLD} m={0.9} r={0.2} /></S> })}
  <Spin s={2}><B s={[0.3, 0.006, 0.006]} r={[0, 0, 0.5]}><Glow c={c} i={3} /></B></Spin></group>
const Tokamak: FC<P> = ({ c, a }) => <group rotation={[0.5, 0, 0]}><mesh scale={[1, 1, 1.4]}><torusGeometry args={[0.18, 0.08, 16, 48]} /><Mt c={STEEL} m={0.7} r={0.3} t={0.55} /></mesh>
  <mesh scale={[1, 1, 1.4]}><torusGeometry args={[0.18, 0.045, 12, 48]} /><meshBasicMaterial color="#ff7bd5" toneMapped={false} /></mesh>
  {Array.from({ length: 12 }, (_, i) => <T key={i} R={0.1} tube={0.012} p={[Math.cos(i * TAU / 12) * 0.18, Math.sin(i * TAU / 12) * 0.18, 0]} r={[Math.PI / 2, 0, i * TAU / 12]}><Mt c={c} m={0.8} /></T>)}<S rad={0.01} p={[0, 0, 0.2]}><Glow c={a} /></S></group>
const Fusion: FC<P> = ({ c, a }) => <group><C r1={0.08} r2={0.08} h={0.22} r={[0, 0, Math.PI / 2]}><Mt c={GOLD} m={1} r={0.2} t={0.5} /></C><S rad={0.035}><meshBasicMaterial color="#fff3c4" toneMapped={false} /></S>
  {Array.from({ length: 16 }, (_, i) => { const t = i * TAU / 16; return <B key={i} s={[0.004, 0.004, 0.5]} p={[0, Math.cos(t) * 0.15, Math.sin(t) * 0.15]} r={[t, 0, 0]}><Glow c={i % 2 ? a : c} i={2} /></B> })}</group>
const Reactor: FC<P> = ({ c, a }) => <group><C r1={0.09} r2={0.11} h={0.3}><Mt c={STEEL} m={0.7} /></C><C r1={0.04} r2={0.04} h={0.05} p={[0, 0.17, 0]}><Glow c={a} /></C>
  {[0, 1, 2, 3].map(i => <B key={i} s={[0.24, 0.24, 0.006]} p={[Math.cos(i * Math.PI / 2) * 0.2, 0.06, Math.sin(i * Math.PI / 2) * 0.2]} r={[0, -i * Math.PI / 2 + Math.PI / 2, 0]}><Mt c={c} m={0.5} r={0.3} /></B>)}</group>
const Trap: FC<P> = ({ c, a }) => <group><C r1={0.12} r2={0.12} h={0.36}><Mt c={STEEL} m={0.85} r={0.25} /></C><C r1={0.125} r2={0.125} h={0.05} p={[0, 0.1, 0]}><Mt c={c} m={0.6} /></C>
  <B s={[0.5, 0.02, 0.28]} p={[0, -0.2, 0]}><Mt c={DARK} /></B><Spin s={2} p={[0, 0, 0.13]}><Pts n={30} c={a} size={0.02} f={i => [Math.cos(i) * 0.03, Math.sin(i * 1.7) * 0.03, 0]} /></Spin>
  <C r1={0.04} r2={0.04} h={0.01} p={[0, 0, 0.12]} r={[Math.PI / 2, 0, 0]}><Glass o={0.6} /></C></group>
const Ocean: FC<P> = ({ c, a }) => { const g = useMemo(() => new THREE.PlaneGeometry(0.6, 0.5, 30, 24), [])
  useFrame(({ clock }) => { const p = g.attributes.position, t = clock.elapsedTime; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -0.12 + Math.sin(x * 14 + t) * 0.02 + Math.cos(y * 9 + t * 0.6) * 0.04 + Math.exp(-((x - 0.1) ** 2 + y ** 2) * 40) * 0.14) } p.needsUpdate = true })
  return <group rotation={[-1.2, 0, 0]}><mesh geometry={g}><meshStandardMaterial color={c} wireframe emissive={a} emissiveIntensity={0.5} /></mesh></group> }
const Water: FC<P> = ({ c, a }) => <group><S rad={0.13} p={[0, -0.05, 0]}><meshPhysicalMaterial color="#6fc4ff" transmission={0.4} roughness={0.05} transparent opacity={0.8} /></S>
  <C r1={0} r2={0.125} h={0.22} p={[0, 0.12, 0]}><meshPhysicalMaterial color="#6fc4ff" roughness={0.05} transparent opacity={0.8} /></C><Solar c={c} a={a} /></group>
const Tank: FC<P> = ({ c, a }) => <group><C r1={0.14} r2={0.14} h={0.36}><Mt c={STEEL} m={0.85} r={0.25} /></C><S rad={0.14} p={[0, 0.18, 0]} sc={[1, 0.4, 1]}><Mt c={STEEL} m={0.85} /></S>
  <B s={[0.1, 0.18, 0.01]} p={[0, 0, 0.14]}><Mt c={a} e={0.5} t={0.8} /></B><C r1={0.015} r2={0.015} h={0.2} p={[0.2, 0.08, 0]} r={[0, 0, 1.2]}><Mt c={c} /></C><B s={[0.36, 0.03, 0.36]} p={[0, -0.19, 0]}><Mt c={DARK} /></B></group>
const Ingot: FC<P> = ({ c, a }) => <group>{[0, 1, 2].map(i => <B key={i} s={[0.32, 0.07, 0.1]} p={[0, -0.15 + i * 0.075, (i % 2) * 0.03]}><Mt c={i === 2 ? a : '#9aa0aa'} m={0.9} r={0.3} e={i === 2 ? 0.4 : 0} /></B>)}
  <Pts n={20} c="#bfe8ff" size={0.025} f={i => [Math.cos(i) * 0.15, 0.05 + i * 0.012, Math.sin(i) * 0.05]} /><S rad={0.02} p={[0.2, 0.1, 0]}><Mt c={c} /></S></group>
const Machine: FC<P> = ({ c, a }) => <group><B s={[0.36, 0.28, 0.26]}><Mt c={GOLD} m={0.8} r={0.3} /></B>{[-0.08, 0.08].map(x => <Spin key={x} ax="z" s={6} p={[x, 0.04, 0.135]}><B s={[0.12, 0.012, 0.005]}><Mt c={DARK} /></B><B s={[0.012, 0.12, 0.005]}><Mt c={DARK} /></B></Spin>)}
  {[-0.08, 0.08].map(x => <T key={x} R={0.07} tube={0.006} p={[x, 0.04, 0.132]}><Mt c={c} /></T>)}<B s={[0.3, 0.02, 0.005]} p={[0, -0.09, 0.132]}><Glow c={a} /></B></group>

const MODELS: Record<string, FC<P>> = {
  phone: Phone, tablet: Tablet, book: Book, apps: Apps, chip: Chip, photonic: Photonic, server: Server, mic: Mic, chat: Chat, coin: Coin, antenna: Antenna, dish: Dish,
  camera: Camera, battery: Battery, solar: Solar, printer: Printer, pill: Pill, vial: Vial, syringe: Syringe, sample: Sample, petri: Petri, burger: Burger, clock: Clock, compass: Compass,
  rocket: Rocket, shuttle: Shuttle, capsule: Capsule, orion: Orion, lander: Lander, rover: Rover, helicopter: Helicopter, probe: Probe, satellite: Satellite, cubesat: Cubesat,
  telescope: Telescope, mirror: Mirror, station: Station, tower: Tower, astronaut: Astronaut, habitat: Habitat, dome: Dome, shuttlebus: Shuttlebus, truck: Truck, plane: Plane,
  evtol: Evtol, ship: Ship, submarine: Submarine, tractor: Tractor, humanoid: Humanoid, robotarm: RobotArm, city: City, go: Go, helmet: Helmet, tree: Tree, wheat: Wheat, plant: Plant,
  dna: DNA, baby: DNA, cell: Cell, tcell: TCell, protein: Protein, brain: Brain, heart: Heart, kidney: Kidney, eye: Eye, hand: Hand, footprint: Footprint, skull: Skull, fossil: Skull,
  mosquito: Mosquito, fly: Fly, whale: Whale, planet: Planet, saturn: Saturn, moon: Moon, globe: Globe, comet: Comet, asteroid: Asteroid, cigar: Cigar, binary: Binary,
  blackhole: Blackhole, galaxy: Galaxy, wave: Wave, pulsar: Pulsar, magnetar: Magnetar, exoplanet: Exoplanet, ring: Ring, collision: Collision, lattice: Lattice, cloak: Cloak,
  neural: Neural, attention: Attention, duo: Duo, detector: Detector, tokamak: Tokamak, fusion: Fusion, reactor: Reactor, trap: Trap, ocean: Ocean, water: Water,
  bioreactor: Tank, filter: Machine, moxie: Machine, steel: Ingot,
}
export const hasModel = (k: string) => k in MODELS

// Maquette d'un événement. « faded » : souvenir qui s'estompe (couleurs ternies).
export function Artefact({ kind, color, light, faded = false }: { kind: string; color: string; light: string; faded?: boolean }) {
  const M = MODELS[kind] ?? Planet
  return <M c={faded ? '#8a857c' : color} a={faded ? '#a8a39a' : light} />
}
