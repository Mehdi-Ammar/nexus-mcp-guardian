// Textures dessinées en canvas (pas de fichier externe : fonctionne hors ligne et en VR).
import * as THREE from 'three'

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
const FONT = 'Inter, system-ui, sans-serif'

export function signTex(main: string, sub: string, dark = true) {
  return canvasTex(512, 192, c => {
    c.fillStyle = dark ? '#26231f' : '#f2ede2'; c.fillRect(0, 0, 512, 192)
    c.strokeStyle = '#b08d57'; c.lineWidth = 6; c.strokeRect(10, 10, 492, 172)
    c.fillStyle = dark ? '#f2ede2' : '#26231f'; c.textAlign = 'center'
    c.font = `600 92px ${FONT}`; c.fillText(main, 256, 112)
    c.fillStyle = '#b08d57'; c.font = `500 28px ${FONT}`; c.fillText(sub, 256, 160)
  })
}
export function wallYearTex(year: string, sub: string) {
  return canvasTex(768, 320, c => {
    c.clearRect(0, 0, 768, 320); c.textAlign = 'center'
    c.fillStyle = 'rgba(60,48,32,.85)'; c.font = `300 210px ${FONT}`; c.fillText(year, 384, 215)
    c.fillStyle = 'rgba(120,96,60,.9)'; c.font = `500 34px ${FONT}`; c.fillText(sub, 384, 280)
  })
}
export function plaqueTex(label: string, color: string) {
  return canvasTex(256, 96, c => {
    c.fillStyle = '#d8d0bf'; c.fillRect(0, 0, 256, 96); c.fillStyle = color; c.fillRect(0, 0, 14, 96)
    c.fillStyle = '#26231f'; c.textAlign = 'left'; let fs = 30; c.font = `600 ${fs}px ${FONT}`
    while (c.measureText(label.toUpperCase()).width > 205 && fs > 14) { fs -= 2; c.font = `600 ${fs}px ${FONT}` }
    c.fillText(label.toUpperCase(), 30, 58)
  })
}
export function btnTex(a: string, b: string) {
  return canvasTex(256, 170, c => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 170); c.fillStyle = '#26231f'; c.textAlign = 'center'
    c.font = `600 80px ${FONT}`; c.fillText(a, 128, 98); c.font = `500 36px ${FONT}`; c.fillText(b, 128, 148)
  })
}
export function screenTex(text: string) {
  return canvasTex(512, 128, c => {
    c.fillStyle = '#0d0c0a'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#ffcf7a'; c.textAlign = 'center'
    c.font = `600 62px ${FONT}`; c.fillText(text, 256, 88)
  })
}
export function wrap(c: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(' '), lines: string[] = []; let cur = ''
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur); return lines
}
export function cardTex(icon: string, cat: string, year: number, title: string, desc: string, color: string, date = '', future = false) {
  return canvasTex(1024, 640, c => {
    c.fillStyle = '#f6f2ea'; c.fillRect(0, 0, 1024, 640)
    c.fillStyle = color; c.fillRect(0, 0, 1024, 18)
    c.strokeStyle = '#b08d57'; c.lineWidth = 4; c.strokeRect(14, 30, 996, 596)
    c.fillStyle = '#7a6a52'; c.font = `500 34px ${FONT}`; c.textAlign = 'left'; c.fillText(`${icon}  ${cat} · ${date || year}`.slice(0, 60), 54, 92)
    let y = 120
    if (future) { c.fillStyle = '#d9a400'; c.fillRect(54, y - 4, 916, 44); c.fillStyle = '#26231f'; c.font = `800 26px ${FONT}`; c.fillText('PROJECTION DU FUTUR — SCÉNARIO PROSPECTIF, NON CONFIRMÉ', 70, y + 28); y += 58 }
    c.fillStyle = '#26231f'; c.font = `700 54px ${FONT}`; y += 52
    for (const l of wrap(c, title, 910).slice(0, 2)) { c.fillText(l, 54, y); y += 62 }
    c.fillStyle = '#3d3830'; c.font = `400 38px ${FONT}`; y += 12
    for (const l of wrap(c, desc, 910).slice(0, future ? 4 : 5)) { c.fillText(l, 54, y); y += 50 }
    c.fillStyle = '#8a7c66'; c.font = `500 26px ${FONT}`; c.fillText('E / clic : refermer   ·   F : écouter   ·   fiche complète à droite', 54, 604)
  })
}
