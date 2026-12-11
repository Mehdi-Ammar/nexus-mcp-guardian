// Identité visuelle des 41 chambres : nom, phrase d'accroche, technologies de l'époque,
// couleur dominante et famille d'architecture (style). Lit directement le JSON : utilisable côté DOM et côté 3D.
import raw from './data/museum.json'
export type Style = 'retro' | 'flat' | 'neural' | 'ai' | 'eco' | 'space' | 'bio' | 'holo' | 'memory'
export interface Theme { year: number; name: string; tag: string; tech: string; color: string; accent: string; style: Style }

// Couleur dominante de chaque chambre. Nom, accroche et technologies viennent du contenu (museum.json).
const COLORS: Record<number, string> = { 2006: '#4fb0e6', 2007: '#8f9db0', 2008: '#e0622c', 2009: '#7bc043', 2010: '#8a6bd6', 2011: '#2fb3a8', 2012: '#d94f4f', 2013: '#eaa93a', 2014: '#2b6fe0', 2015: '#1fa88a', 2016: '#7a5cff', 2017: '#00b8d4', 2018: '#ff5a3c', 2019: '#ff9f1c', 2020: '#ff4d6d', 2021: '#f2b632', 2022: '#ff8a3d', 2023: '#3d7bff', 2024: '#a45cf0', 2025: '#19c37d', 2026: '#3f9b4f', 2027: '#d68c2e', 2028: '#1f8fb8', 2029: '#6fb35a', 2030: '#e0b43a', 2031: '#4f8fbf', 2032: '#a7a3c4', 2033: '#d46a9a', 2034: '#3f5fd9', 2035: '#d9532b', 2036: '#2a9d8f', 2037: '#7bd389', 2038: '#5ec2e0', 2039: '#f08a4b', 2040: '#9b72cf', 2041: '#4de1d2', 2042: '#6c8cff', 2043: '#ff8fb1', 2044: '#b4f06c', 2045: '#a78bfa', 2046: '#d6b25e' }

const styleOf = (y: number): Style => y <= 2010 ? 'retro' : y <= 2015 ? 'flat' : y <= 2020 ? 'neural' : y <= 2025 ? 'ai'
  : y <= 2030 ? 'eco' : y <= 2035 ? 'space' : y <= 2040 ? 'bio' : y <= 2045 ? 'holo' : 'memory'

// Éclaircit une couleur hexadécimale vers le blanc (accent lumineux dérivé de la couleur dominante).
export function mix(hex: string, to: string, t: number) {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const a = p(hex), b = p(to)
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

export const THEMES: Record<number, Theme> = Object.fromEntries(
  (raw as { floors: { rooms: { year: number; theme: string; tagline: string; tech: string }[] }[] }).floors.flatMap(f => f.rooms).map(r =>
    [r.year, { year: r.year, name: r.theme, tag: r.tagline, tech: r.tech, color: COLORS[r.year], accent: mix(COLORS[r.year], '#ffffff', 0.45), style: styleOf(r.year) }]))
export const themeOf = (y: number): Theme => THEMES[y]

// Libellé de l'ambiance, affiché dans l'interface.
export const STYLE_LABEL: Record<Style, string> = {
  retro: 'Ambiance rétro-tech', flat: 'Ambiance design épuré', neural: 'Ambiance néons et réseaux de neurones', ai: 'Ambiance circuits et IA',
  eco: 'Ambiance bois et verdure', space: 'Ambiance station spatiale', bio: 'Ambiance bio-luminescente', holo: 'Ambiance hologrammes et matériaux lumineux',
  memory: 'Ambiance marbre et or',
}
