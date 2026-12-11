// Monde partagé (hors React) : dimensions, géométries, collisions et état du joueur.
import * as THREE from 'three'
import { museum } from './store'
import type { YearState } from './types'

export const TAU = Math.PI * 2
export const GAP = 4, SLAB = 0.15, WALL_H = 3.85, EYE = 1.65, CAB_H = 2.6
export const R_CAB_IN = 0.9, R_CAB = 0.95, R_SH_IN = 1.1, R_SH_OUT = 1.25
export const R_HALL = 3.5, R_RW = 3.7, R_ROOM = 7.2, R_OUT = 7.4
export const A_ELEV = 0, DOOR_E = 0.5, DOOR_R = 0.26 // demi-ouvertures (rad) : ascenseur / portes des chambres

export const floorY = (i: number) => -i * GAP
export const norm = (a: number) => ((a % TAU) + TAU) % TAU
export const angDiff = (a: number, b: number) => { const d = norm(a - b); return d > Math.PI ? d - TAU : d }
export const pos = (a: number, r: number, y = 0): [number, number, number] => [Math.cos(a) * r, y, -Math.sin(a) * r]

export function roomAng(n: number, k: number) {
  const a0 = (k / n) * TAU, a1 = ((k + 1) / n) * TAU
  return { a0, a1, ac: n === 1 ? Math.PI : (a0 + a1) / 2 }
}
export function vitPos(n: number, k: number, i: number) { // emplacement des 4 vitrines d'une chambre
  const { ac } = roomAng(n, k)
  return n === 1 ? { a: ac + Math.PI / 4 + i * Math.PI / 2, r: 5.8 } : { a: ac + (i - 1.5) * 0.27, r: 6.3 }
}

// Portion d'anneau extrudée vers le haut (de y=0 à y=depth), même repère que pos().
export function ringGeo(r0: number, r1: number, a0: number, a1: number, depth: number) {
  const s = new THREE.Shape()
  if (a1 - a0 >= TAU - 1e-3) {
    s.absarc(0, 0, r1, 0, TAU, false)
    if (r0 > 0) { const h = new THREE.Path(); h.absarc(0, 0, r0, 0, TAU, true); s.holes.push(h) }
  } else { s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true) }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 })
  g.rotateX(-Math.PI / 2)
  return g
}

export type Phase = 'idle' | 'closing' | 'riding' | 'opening'
export const W = {
  x: 0.25, z: 0, yaw: Math.PI / 2, pitch: 0,
  floor: 0, target: 0, shown: 0, cabY: 0, door: 1, phase: 'idle' as Phase, rideT: 0,
  room: -1, aimId: '',
  keys: {} as Record<string, boolean>, joy: { x: 0, y: 0 },
  states: {} as Record<number, YearState>,
}
export const REG = new Set<THREE.Object3D>() // objets interactifs
export const FLOORS: (THREE.Object3D | null)[] = []
;(globalThis as any).__W = W

export const inCab = () => Math.hypot(W.x, W.z) < 0.9

export function walkable(x: number, z: number, fi: number) {
  const r = Math.hypot(x, z), a = norm(Math.atan2(-z, x))
  if (r <= 0.78) return true // cabine
  const f = museum.floors[fi], n = f.rooms.length
  if (r < 1.5) return Math.abs(angDiff(a, A_ELEV)) <= 0.45 // porte de l'ascenseur
  if (r <= 3.25) return true // hall
  if (r < 3.95) { // portes des chambres (fermées si le souvenir est effacé)
    for (let k = 0; k < n; k++)
      if (Math.abs(angDiff(a, roomAng(n, k).ac)) <= 0.19 && W.states[f.rooms[k].year] !== 'locked') return true
    return false
  }
  if (r > 7.0) return false
  const k = n === 1 ? 0 : Math.min(n - 1, Math.floor(a / (TAU / n)))
  if (n > 1) { const { a0, a1 } = roomAng(n, k), m = 0.3 / r; if (a < a0 + m || a > a1 - m) return false }
  for (let i = 0; i < 4; i++) { // vitrines = obstacles
    const v = vitPos(n, k, i), dx = x - Math.cos(v.a) * v.r, dz = z + Math.sin(v.a) * v.r
    if (dx * dx + dz * dz < 0.55 * 0.55) return false
  }
  return true
}

export function roomAt(x: number, z: number, fi: number) { // index de chambre sous le joueur, -1 sinon
  const r = Math.hypot(x, z); if (r < 3.9) return -1
  const n = museum.floors[fi].rooms.length, a = norm(Math.atan2(-z, x))
  return n === 1 ? 0 : Math.min(n - 1, Math.floor(a / (TAU / n)))
}
