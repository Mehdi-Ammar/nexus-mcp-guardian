// Visite immersive à la première personne : ascenseur central, hall circulaire, 5 chambres par étage,
// 4 vitrines par chambre. Clavier/souris, tactile, ou casque VR (WebXR).
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { XR, XROrigin, useXR, useXRControllerLocomotion } from '@react-three/xr'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { museum, useMuseum, YEAR_MAX, YEAR_MIN, type WarpReq } from '../store'
import { type Floor, type Room } from '../types'
import { btnTex, screenTex, signTex } from '../tex'
import { Hot, RoomTheme, getMats } from './RoomTheme'
import { Vitrine } from './Vitrine'
import { themeOf } from '../themes'
import { A_ELEV, CAB_H, DOOR_E, DOOR_R, EYE, FLOORS, GAP, R_CAB, R_CAB_IN, R_HALL, R_OUT, R_ROOM, R_RW, R_SH_IN, R_SH_OUT,
  REG, SLAB, TAU, W, WALL_H, floorY, inCab, pos, ringGeo, roomAng, roomAt, vitPos, walkable } from '../world'
import { Hud, xrStore } from './Hud'

const BRASS = '#b08d57', GRAPHITE = '#2d2b28'
const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)
const M = {
  plaster: mat({ color: '#eee8dc', roughness: 0.92 }), wall2: mat({ color: '#d9d1c2', roughness: 0.92 }),
  marble: mat({ color: '#d7d0c4', roughness: 0.25, metalness: 0.05 }), brass: mat({ color: BRASS, metalness: 0.9, roughness: 0.3 }),
  steel: mat({ color: '#b9b3a8', metalness: 0.7, roughness: 0.35 }), dark: mat({ color: GRAPHITE, roughness: 0.55, metalness: 0.2 }),
  ceil: mat({ color: '#f3eee4', roughness: 1 }),
}
const speak = (t: string) => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; speechSynthesis.speak(u) }

/* ---------- chambre ---------- */
function RoomView({ room, k, n, f, fi, dim, seen }: { room: Room; k: number; n: number; f: Floor; fi: number; dim: number; seen: boolean }) {
  const { states } = useMuseum()
  const st = states[room.year], locked = st === 'locked', faded = st === 'fading'
  const { a0, a1, ac } = roomAng(n, k), mats = getMats(themeOf(room.year))
  const segs = useMemo(() => [[a0, ac - DOOR_R], [ac + DOOR_R, a1]].map(([s, e]) => ringGeo(R_HALL, R_RW, s, e, WALL_H)), [a0, a1, ac])
  const floor = useMemo(() => ringGeo(R_HALL, R_OUT, a0, a1, SLAB), [a0, a1])
  const lintel = useMemo(() => ringGeo(R_HALL, R_RW, ac - DOOR_R, ac + DOOR_R, WALL_H - 2.4), [ac])
  const door = useMemo(() => ringGeo(R_HALL + 0.03, R_RW - 0.03, ac - DOOR_R, ac + DOOR_R, 2.4), [ac])
  const woodCol = locked ? '#47423c' : faded ? '#7a6b58' : mats.th.color
  return <group>
    <mesh geometry={floor} position={[0, -SLAB, 0]}><meshStandardMaterial color={seen ? '#1a1a1a' : woodCol} roughness={0.5} metalness={0.05} /></mesh>
    {segs.map((g, i) => <mesh key={i} geometry={g} material={M.plaster} />)}
    <mesh geometry={lintel} position={[0, 2.4, 0]} material={M.plaster} />
    {n > 1 && <mesh position={pos(a0, (R_RW + R_ROOM) / 2, WALL_H / 2)} rotation={[0, a0, 0]} material={mats.wall}>
      <boxGeometry args={[R_ROOM - R_RW, WALL_H, 0.15]} /></mesh>}
    {locked && <mesh geometry={door} material={M.dark} />}
    <mesh position={pos(ac, 5.2, WALL_H - 0.01)} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.35, 24]} /><meshBasicMaterial color={mats.th.accent} /></mesh>
    <RoomTheme year={room.year} k={k} n={n} fi={fi} locked={locked} dim={dim} full={seen} />
    {room.items.map((it, i) => { const v = vitPos(n, k, i)
      return <Vitrine key={it.id} item={it} a={v.a} r={v.r} k={k} fi={fi} locked={locked} faded={faded} mats={mats} seen={seen} future={!!room.future} fiction={!!room.fiction} /> })}
  </group>
}

/* ---------- étage ---------- */
function FloorView({ f, fi, dim }: { f: Floor; fi: number; dim: number }) {
  const n = f.rooms.length, { floorIdx, moving, warpReq } = useMuseum(); const [seen, setSeen] = useState(false)
  // Les textures d'un étage ne sont fabriquées que lorsqu'on s'en approche (étage voisin, trajet en cours, téléportation).
  useEffect(() => { if (Math.abs(floorIdx - fi) <= 1 || (moving && W.target === fi) || (warpReq && warpReq.year >= f.from && warpReq.year <= f.to)) setSeen(true) }, [floorIdx, moving, warpReq])
  const g = useMemo(() => ({
    hall: ringGeo(R_SH_IN, R_HALL, 0, TAU, SLAB), shaft: ringGeo(R_SH_IN, R_SH_OUT, DOOR_E, TAU - DOOR_E, WALL_H),
    shaftLintel: ringGeo(R_SH_IN, R_SH_OUT, -DOOR_E, DOOR_E, WALL_H - 2.4), outer: ringGeo(R_ROOM, R_OUT, 0, TAU, WALL_H),
    skirt: ringGeo(R_ROOM - 0.03, R_ROOM, 0, TAU, 0.12), ceil: ringGeo(R_SH_IN, R_OUT, 0, TAU, SLAB), inlay: ringGeo(2.35, 2.42, 0, TAU, 0.012),
  }), [])
  const plaque = useMemo(() => signTex(String(f.from === f.to ? f.from : `${f.from}–${f.to}`), f.from === f.to ? 'Hall principal' : 'Étage'), [f])
  return <group position={[0, floorY(fi), 0]} ref={(o: THREE.Group | null) => { FLOORS[fi] = o }}>
    <mesh geometry={g.hall} position={[0, -SLAB, 0]} material={M.marble} />
    <mesh geometry={g.inlay} position={[0, 0.003, 0]} material={M.brass} />
    <mesh geometry={g.shaft} material={M.plaster} /><mesh geometry={g.shaftLintel} position={[0, 2.4, 0]} material={M.plaster} />
    <mesh geometry={g.outer} material={M.wall2} /><mesh geometry={g.skirt} material={M.brass} />
    <mesh geometry={g.ceil} position={[0, WALL_H, 0]} material={M.ceil} />
    <mesh position={[0, WALL_H - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.5, 0.05, 8, 64]} /><meshStandardMaterial color={f.color} metalness={0.8} roughness={0.35} /></mesh>
    <mesh position={pos(A_ELEV, R_SH_OUT + 0.03, 2.8)} rotation={[0, A_ELEV + Math.PI / 2, 0]}><planeGeometry args={[1.5, 0.56]} /><meshBasicMaterial map={plaque} /></mesh>
    <pointLight position={[0, WALL_H - 0.4, 0]} color="#ffe8c8" intensity={30 * dim} distance={9} />
    <pointLight position={pos(Math.PI, 2.6, WALL_H - 0.4)} color="#ffe8c8" intensity={12 * dim} distance={7} />
    {f.rooms.map((r, k) => <RoomView key={r.year} room={r} k={k} n={n} f={f} fi={fi} dim={dim} seen={seen} />)}
  </group>
}

/* ---------- ascenseur ---------- */
function CabButton({ i, f }: { i: number; f: Floor }) {
  const { setMoving } = useMuseum(); const m = useRef<THREE.MeshBasicMaterial>(null)
  const tex = useMemo(() => btnTex(String(f.from), f.from === f.to ? 'Hall' : String(f.to)), [f])
  const col = i % 3, row = Math.floor(i / 3), zz = (1 - col) * 0.27, xx = -Math.sqrt(0.88 * 0.88 - zz * zz)
  const p: [number, number, number] = [xx, 1.78 - row * 0.2, zz], ry = Math.atan2(-xx, -zz)
  useFrame(() => { m.current?.color.set(W.aimId === `btn-${i}` ? '#ffd27a' : W.floor === i ? '#f0c98a' : '#ffffff') })
  const use = () => { if (W.phase !== 'idle' || i === W.floor) return; W.target = i; W.phase = 'closing'; W.rideT = 0; setMoving(true) }
  return <group position={p} rotation={[0, ry, 0]}>
    <mesh><planeGeometry args={[0.24, 0.16]} /><meshBasicMaterial ref={m} map={tex} /></mesh>
    <Hot id={`btn-${i}`} floor="cab" args={[0.28, 0.19, 0.12]} label={`Étage ${f.label}`} can={() => inCab() && W.phase === 'idle'} use={use} />
  </group>
}
function Cab() {
  const g = useRef<THREE.Group>(null), door = useRef<THREE.Group>(null)
  const { floorIdx, moving } = useMuseum()
  const geo = useMemo(() => ({ wall: ringGeo(R_CAB_IN, R_CAB, DOOR_E, TAU - DOOR_E, CAB_H), lintel: ringGeo(R_CAB_IN, R_CAB, -DOOR_E, DOOR_E, CAB_H - 2.4),
    panel: ringGeo(R_CAB_IN + 0.005, R_CAB - 0.005, -DOOR_E, DOOR_E, 2.45), floor: ringGeo(0, R_SH_IN, 0, TAU, 0.05), roof: ringGeo(0, R_CAB, 0, TAU, 0.06) }), [])
  const screen = useMemo(() => screenTex(moving ? '↕  …' : (museum.floors[floorIdx].from === museum.floors[floorIdx].to ? 'Hall ' + museum.floors[floorIdx].from : museum.floors[floorIdx].from + '–' + museum.floors[floorIdx].to)), [floorIdx, moving])
  useFrame(() => { if (g.current) g.current.position.y = W.cabY; if (door.current) door.current.position.y = W.door * 2.5 })
  return <group ref={g}>
    <mesh geometry={geo.floor} position={[0, -0.05, 0]} material={M.dark} />
    <mesh geometry={geo.wall} material={M.steel} /><mesh geometry={geo.lintel} position={[0, 2.4, 0]} material={M.steel} />
    <mesh geometry={geo.roof} position={[0, CAB_H, 0]} material={M.dark} />
    <group ref={door}><mesh geometry={geo.panel} material={M.brass} /></group>
    <mesh position={[-0.875, 2.1, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.7, 0.18]} /><meshBasicMaterial map={screen} /></mesh>
    <mesh position={[0, CAB_H - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.3, 24]} /><meshBasicMaterial color="#fff2d8" /></mesh>
    <pointLight position={[0, 2.3, 0]} color="#ffe2b0" intensity={5} distance={4} />
    {museum.floors.map((f, i) => <CabButton key={f.id} i={i} f={f} />)}
  </group>
}

function doWarp(q: WarpReq, a: ReturnType<typeof useMuseum>) {
  const fi = museum.floors.findIndex(f => q.year >= f.from && q.year <= f.to); if (fi < 0) return
  const f = museum.floors[fi], k = f.rooms.findIndex(r => r.year === q.year), { ac } = roomAng(f.rooms.length, k), r = q.mode === 'in' ? 4.5 : 2.7
  W.floor = fi; W.target = fi; W.cabY = floorY(fi); W.door = 1; W.phase = 'idle'; W.rideT = 0
  W.x = Math.cos(ac) * r; W.z = -Math.sin(ac) * r; W.pitch = 0
  W.yaw = q.mode === 'in' ? ac - Math.PI / 2 : ac + Math.PI / 2 // vers le fond de la chambre / vers le centre du hall
  W.room = -2; a.setOpenItem(null); a.setMoving(false); a.goFloor(fi)
}

/* ---------- joueur : clavier / souris / tactile / casque VR ---------- */
function Player({ originRef }: { originRef: React.RefObject<THREE.Group | null> }) {
  const { camera, gl } = useThree(); const api = useMuseum(); const A = useRef(api); A.current = api
  const presenting = !!useXR(s => s.session); const ray = useMemo(() => new THREE.Raycaster(), []); const v2 = useMemo(() => new THREE.Vector2(), [])
  useXRControllerLocomotion(originRef, { speed: 2 }, { type: 'snap' })
  camera.rotation.order = 'YXZ'

  const pick = (nx: number, ny: number) => {
    ray.setFromCamera(v2.set(nx, ny), camera); ray.far = 3.6
    const list = [...REG].filter(o => o.parent && (o.userData.floor === W.shown || o.userData.floor === 'cab'))
    for (const h of ray.intersectObjects(list, false)) if (h.object.userData.can()) return h.object
    return null
  }
  const useAimed = (nx = 0, ny = 0) => { const o = pick(nx, ny); if (o) o.userData.use() }

  useEffect(() => {
    const el = gl.domElement, typing = (t: EventTarget | null) => t instanceof HTMLElement && /INPUT|TEXTAREA/.test(t.tagName)
    const locked = () => document.pointerLockElement === el
    let drag = false
    const kd = (e: KeyboardEvent) => { if (typing(e.target) || !A.current.started) return; W.keys[e.code] = true
      if (e.code === 'KeyE') useAimed(); if (e.code === 'KeyF' && A.current.openItem) { const it = A.current.openItem; speak(`${it.future ? 'Projection du futur, scénario non confirmé. ' : ''}${it.title}. ${it.date}. ${it.description} ${it.history}`) }
      const inRoom = W.phase === 'idle' && W.room >= 0, yr = A.current.roomYear
      if (e.code === 'KeyX' && inRoom && yr) A.current.warpTo(yr, 'out')
      if ((e.code === 'KeyN' || e.code === 'KeyB') && inRoom && yr) { const t = yr + (e.code === 'KeyN' ? 1 : -1); if (t >= YEAR_MIN && t <= YEAR_MAX) A.current.warpTo(t, 'in') }
      const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)
      if (m && inRoom) { const it = museum.floors[W.floor].rooms[W.room].items[Number(m[1]) - 1]; A.current.setOpenItem(A.current.openItem?.id === it.id ? null : it) } }
    const ku = (e: KeyboardEvent) => { W.keys[e.code] = false }
    const look = (dx: number, dy: number, s = 0.0022) => { W.yaw -= dx * s; W.pitch = Math.max(-1.3, Math.min(1.3, W.pitch - dy * s)) }
    const mm = (e: MouseEvent) => { if (locked() || drag) look(e.movementX, e.movementY) }
    const md = () => { drag = true }, mu = () => { drag = false }
    const click = () => { if (!A.current.started) return; if (locked()) useAimed(); else try { (el.requestPointerLock() as any)?.catch?.(() => {}) } catch { /* ignoré */ } }
    // tactile : moitié gauche = joystick, moitié droite = regard, tap = interagir
    let joyId = -1, lookId = -1, jo = { x: 0, y: 0 }, lp = { x: 0, y: 0, t: 0, moved: 0 }
    const ts = (e: TouchEvent) => { e.preventDefault(); for (const t of Array.from(e.changedTouches)) {
      if (t.clientX < innerWidth * 0.4 && joyId < 0) { joyId = t.identifier; jo = { x: t.clientX, y: t.clientY } }
      else if (lookId < 0) { lookId = t.identifier; lp = { x: t.clientX, y: t.clientY, t: performance.now(), moved: 0 } } } }
    const tm = (e: TouchEvent) => { e.preventDefault(); for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyId) { W.joy.x = Math.max(-1, Math.min(1, (t.clientX - jo.x) / 50)); W.joy.y = Math.max(-1, Math.min(1, (t.clientY - jo.y) / 50)) }
      if (t.identifier === lookId) { const dx = t.clientX - lp.x, dy = t.clientY - lp.y; lp.moved += Math.abs(dx) + Math.abs(dy); look(dx, dy, 0.005); lp.x = t.clientX; lp.y = t.clientY } } }
    const te = (e: TouchEvent) => { for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyId) { joyId = -1; W.joy.x = W.joy.y = 0 }
      if (t.identifier === lookId) { lookId = -1
        if (lp.moved < 12 && performance.now() - lp.t < 300 && A.current.started) { const r = el.getBoundingClientRect(); useAimed(((t.clientX - r.left) / r.width) * 2 - 1, -(((t.clientY - r.top) / r.height) * 2 - 1)) } } } }
    addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('mousemove', mm)
    el.addEventListener('mousedown', md); addEventListener('mouseup', mu); el.addEventListener('click', click)
    el.addEventListener('touchstart', ts, { passive: false }); el.addEventListener('touchmove', tm, { passive: false }); el.addEventListener('touchend', te)
    return () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('mousemove', mm)
      el.removeEventListener('mousedown', md); removeEventListener('mouseup', mu); el.removeEventListener('click', click)
      el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te) }
  }, [gl, camera])

  useEffect(() => { if (presenting && originRef.current) originRef.current.rotation.y = W.yaw }, [presenting])
  // Téléportation (entrer, sortir, changer d'année) : on attend la fin du fondu, on déplace le joueur, puis on rouvre.
  const warpReq = api.warpReq
  useEffect(() => {
    if (!warpReq) return
    const t = setTimeout(() => { if (W.phase === 'idle') doWarp(warpReq, A.current); A.current.clearWarp() }, 330)
    return () => clearTimeout(t)
  }, [warpReq])


  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), a = A.current, k = W.keys
    W.states = a.states
    // --- ascenseur : portes -> trajet -> portes ---
    const tgtY = floorY(W.target)
    if (W.phase === 'closing') { W.door = Math.max(0, W.door - dt * 1.4); if (W.door <= 0) W.phase = 'riding' }
    else if (W.phase === 'riding') {
      W.rideT += dt; const dist = tgtY - W.cabY
      const sp = Math.min(6, Math.max(1, Math.abs(dist) * 1.2)) * Math.min(1, W.rideT / 1.2), step = sp * dt
      if (Math.abs(dist) <= step) { W.cabY = tgtY; W.floor = W.target; W.phase = 'opening'; a.goFloor(W.target); a.setMoving(false); a.setRoomYear(null); W.room = -1 }
      else W.cabY += Math.sign(dist) * step
    } else if (W.phase === 'opening') { W.door = Math.min(1, W.door + dt * 1.4); if (W.door >= 1) W.phase = 'idle' }
    const busy = W.phase === 'closing' || W.phase === 'riding'
    const feetY = W.phase === 'riding' ? W.cabY : floorY(W.floor)
    // --- déplacement ---
    if (!presenting) {
      camera.rotation.set(W.pitch, W.yaw, 0)
      if (a.started) {
        W.yaw += ((k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0)) * 1.8 * dt
        let fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - W.joy.y, str = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + W.joy.x
        const len = Math.hypot(fwd, str); if (len > 1) { fwd /= len; str /= len }
        if (!busy && len > 0.01) {
          const sp = (k.ShiftLeft ? 4 : 2) * dt, vx = (-Math.sin(W.yaw) * fwd + Math.cos(W.yaw) * str) * sp, vz = (-Math.cos(W.yaw) * fwd - Math.sin(W.yaw) * str) * sp
          if (walkable(W.x + vx, W.z, W.floor)) W.x += vx
          if (walkable(W.x, W.z + vz, W.floor)) W.z += vz
        }
      }
      camera.position.set(W.x, feetY + EYE, W.z)
    } else if (originRef.current) { // casque : la locomotion déplace l'origine, on la contraint ici
      const o = originRef.current
      if (busy || !walkable(o.position.x, o.position.z, W.floor)) { o.position.x = W.x; o.position.z = W.z } else { W.x = o.position.x; W.z = o.position.z }
      if (busy) { const r = Math.hypot(W.x, W.z); if (r > 0.7) { W.x *= 0.7 / r; W.z *= 0.7 / r; o.position.x = W.x; o.position.z = W.z } }
      o.position.y = feetY
    }
    if (busy && !presenting) { const r = Math.hypot(W.x, W.z); if (r > 0.7) { W.x *= 0.7 / r; W.z *= 0.7 / r } }
    // --- étage affiché (un seul à la fois) ---
    W.shown = Math.max(0, Math.min(museum.floors.length - 1, Math.round(-feetY / GAP)))
    FLOORS.forEach((o, i) => { if (o) o.visible = i === W.shown })
    // --- chambre courante ---
    const rm = W.phase === 'riding' ? -1 : roomAt(W.x, W.z, W.floor)
    if (rm !== W.room) { W.room = rm; a.setOpenItem(null)
      if (rm >= 0) { const y = museum.floors[W.floor].rooms[rm].year; a.goYear(y); a.setRoomYear(y) } else a.setRoomYear(null) }
    // --- visée (réticule) ---
    if (!presenting && a.started) {
      const o = (document.pointerLockElement === gl.domElement || matchMedia('(pointer: coarse)').matches) ? pick(0, 0) : null
      const id = o?.userData.id ?? ''
      if (id !== W.aimId) { W.aimId = id; a.setAim(o?.userData.label ?? '') }
    }
  })
  return null
}

function Scene() {
  const { dark } = useMuseum(); const origin = useRef<THREE.Group>(null); const dim = dark ? 0.45 : 1
  return <>
    <color attach="background" args={['#15130f']} />
    <ambientLight intensity={0.45 * dim} color="#fff3e0" /><hemisphereLight args={['#fff6e8', '#6b5a45', 0.35 * dim]} />
    <Environment resolution={256} environmentIntensity={0.5 * dim}>
      <Lightformer form="rect" intensity={2} color="#fff1da" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
      <Lightformer form="rect" intensity={1} color="#ffe2bd" position={[-8, 2, 4]} rotation-y={Math.PI / 2} scale={[10, 5, 1]} />
    </Environment>
    <XROrigin ref={origin} position={[W.x, 0, W.z]} />
    {museum.floors.map((f, i) => <FloorView key={f.id} f={f} fi={i} dim={dim} />)}
    <Cab /><Player originRef={origin} />
  </>
}

export default function Museum3D() {
  return <>
    <Canvas dpr={[1, 1.75]} camera={{ position: [W.x, EYE, W.z], fov: 70, near: 0.05, far: 60 }} aria-label="Musée 3D immersif" style={{ touchAction: 'none' }}>
      <XR store={xrStore}><Scene /></XR>
    </Canvas>
    <Hud />
  </>
}
