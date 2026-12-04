export type Category = "invention" | "decouverte" | "innovation" | "aventure";
export type YearState = "active" | "fading" | "locked";
export interface Source {
  label: string;
  url: string;
}
export interface Feasibility {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  text: string;
}
export interface Projection {
  enablers: string[];
  challenges: string[];
  feasibility: Feasibility;
}
export interface Item {
  id: string;
  category: Category;
  title: string;
  description: string; // courte description (vitrine, plaque, liste)
  date: string; // date précise (réel) ou horizon estimé (prospectif)
  object: string; // maquette 3D présentée dans la vitrine
  history: string; // description historique — ou scénario pour le futur
  context: string; // contexte scientifique — ou « pourquoi c'est envisageable »
  importance: string;
  actors: string[];
  facts: string[];
  source?: Source;
  future?: Projection; // présent uniquement pour 2027–2045
}
export interface Room {
  year: number;
  theme: string;
  tagline: string;
  intro: string;
  tech: string;
  events: { date: string; text: string }[];
  future?: boolean;
  fiction?: boolean;
  items: Item[];
}
export interface Floor {
  id: string;
  label: string;
  from: number;
  to: number;
  color: string;
  rooms: Room[];
}
export interface Museum {
  floors: Floor[];
  secret: { title: string; quiz: { q: string; a: boolean; why: string }[] };
}

// Identité visuelle des quatre vitrines : couleur, lumière, matière du socle et définition affichée.
export const CAT: Record<
  Category,
  {
    icon: string;
    label: string;
    color: string;
    light: string;
    def: string;
    pattern: string;
  }
> = {
  invention: {
    icon: "🔧",
    label: "Invention",
    color: "#b0793a",
    light: "#ffb45e",
    def: "Une création ou un objet nouveau",
    pattern:
      "repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 1px, transparent 1px 18px), repeating-linear-gradient(90deg, rgba(255,255,255,.07) 0 1px, transparent 1px 18px)",
  },
  decouverte: {
    icon: "🔬",
    label: "Découverte",
    color: "#3f6b94",
    light: "#7fd0ff",
    def: "Une nouvelle connaissance scientifique",
    pattern:
      "repeating-radial-gradient(circle at 70% 40%, rgba(255,255,255,.08) 0 1px, transparent 1px 16px)",
  },
  innovation: {
    icon: "💡",
    label: "Innovation",
    color: "#5f8350",
    light: "#9dffb4",
    def: "Une nouvelle application d'une technologie existante",
    pattern:
      "repeating-linear-gradient(60deg, rgba(255,255,255,.06) 0 2px, transparent 2px 20px), repeating-linear-gradient(-60deg, rgba(255,255,255,.06) 0 2px, transparent 2px 20px)",
  },
  aventure: {
    icon: "🧭",
    label: "Aventure humaine",
    color: "#a0433f",
    light: "#ff8a5c",
    def: "Un exploit, une mission, une exploration",
    pattern:
      "repeating-conic-gradient(from 0deg at 75% 45%, rgba(255,255,255,.07) 0 6deg, transparent 6deg 30deg)",
  },
};
export const PROJECTION_LABEL =
  "PROJECTION DU FUTUR — SCÉNARIO PROSPECTIF, NON CONFIRMÉ";
