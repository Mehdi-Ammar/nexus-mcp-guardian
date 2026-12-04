// Contexte global : données du JSON, étage/année courants, mémoire qui s'efface, accessibilité.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import raw from "./data/museum.json";
import type { Item, Museum, YearState } from "./types";

export const museum = raw as Museum;
const YEARS = museum.floors.flatMap((f) => f.rooms.map((r) => r.year));
export const YEAR_MIN = Math.min(...YEARS),
  YEAR_MAX = Math.max(...YEARS);
export type WarpReq = { year: number; mode: "in" | "out" };

interface Ctx {
  floorIdx: number;
  year: number;
  states: Record<number, YearState>;
  paused: boolean;
  openItem: Item | null;
  simple: boolean;
  dark: boolean;
  contrast: boolean;
  secret: boolean;
  started: boolean;
  aim: string;
  moving: boolean;
  roomYear: number | null;
  fade: boolean;
  warpReq: WarpReq | null;
  warpTo(y: number, mode?: "in" | "out"): void;
  clearWarp(): void;
  setStarted(b: boolean): void;
  setAim(s: string): void;
  setMoving(b: boolean): void;
  setRoomYear(y: number | null): void;
  restore(y: number): void;
  goYear(y: number): void;
  goFloor(i: number): void;
  setPaused(p: boolean): void;
  setOpenItem(i: Item | null): void;
  setSimple(b: boolean): void;
  setDark(b: boolean): void;
  setContrast(b: boolean): void;
  setSecret(b: boolean): void;
  live: string;
}
const C = createContext<Ctx>(null!);
export const useMuseum = () => useContext(C);

export function MuseumProvider({ children }: { children: ReactNode }) {
  const [floorIdx, setFloorIdx] = useState(0);
  const [year, setYear] = useState(2046);
  const [paused, setPaused] = useState(false);
  const [openItem, setOpenItem] = useState<Item | null>(null);
  const [simple, setSimple] = useState(false);
  const [dark, setDark] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [secret, setSecret] = useState(false);
  const [live, setLive] = useState("");
  const [started, setStarted] = useState(false);
  const [aim, setAim] = useState("");
  const [moving, setMoving] = useState(false);
  const [roomYear, setRoomYear] = useState<number | null>(null);
  const [warpReq, setWarpReq] = useState<WarpReq | null>(null);
  const [fade, setFade] = useState(false);
  const [states, setStates] = useState<Record<number, YearState>>(
    () =>
      Object.fromEntries(YEARS.map((y) => [y, "active"])) as Record<
        number,
        YearState
      >,
  );

  // Toutes les 20 s : un souvenir actif s'estompe, un souvenir estompé est effacé (sauf l'année visitée).
  useEffect(() => {
    if (paused) return;
    const t = setInterval(
      () =>
        setStates((s) => {
          const n = { ...s };
          const fading = YEARS.filter((y) => n[y] === "fading" && y !== year);
          if (fading.length)
            n[fading[Math.floor(Math.random() * fading.length)]] = "locked";
          const act = YEARS.filter(
            (y) => n[y] === "active" && y !== year && y !== 2046,
          );
          if (act.length)
            n[act[Math.floor(Math.random() * act.length)]] = "fading";
          return n;
        }),
      20000,
    );
    return () => clearInterval(t);
  }, [paused, year]);

  const goFloor = (i: number) => {
    setFloorIdx(i);
    setLive(`Étage ${museum.floors[i].label}`);
  };
  const goYear = (y: number) => {
    const i = museum.floors.findIndex((f) => y >= f.from && y <= f.to);
    setYear(y);
    goFloor(i);
    // Ouvrir une salle restaure les années voisines.
    setStates((s) => ({
      ...s,
      [y - 1]: s[y - 1] ? "active" : s[y - 1],
      [y]: "active",
      [y + 1]: s[y + 1] ? "active" : s[y + 1],
    }));
  };
  // Téléportation douce (fondu) : entrer dans une chambre, en sortir, ou passer à une autre année — même d'un autre étage.
  const warpTo = (y: number, mode: "in" | "out" = "in") => {
    setFade(true);
    setWarpReq({ year: y, mode });
  };
  const clearWarp = () => {
    setWarpReq(null);
    setFade(false);
  };
  const restore = (y: number) => setStates((s) => ({ ...s, [y]: "fading" })); // se « souvenir » d'une salle scellée
  const v = useMemo(
    () => ({
      floorIdx,
      year,
      states,
      paused,
      openItem,
      simple,
      dark,
      contrast,
      secret,
      live,
      started,
      aim,
      moving,
      roomYear,
      fade,
      warpReq,
      warpTo,
      clearWarp,
      setStarted,
      setAim,
      setMoving,
      setRoomYear,
      restore,
      goYear,
      goFloor,
      setPaused,
      setOpenItem,
      setSimple,
      setDark,
      setContrast,
      setSecret,
    }),
    [
      floorIdx,
      year,
      states,
      paused,
      openItem,
      simple,
      dark,
      contrast,
      secret,
      live,
      started,
      aim,
      moving,
      roomYear,
      fade,
      warpReq,
    ],
  );
  return <C.Provider value={v}>{children}</C.Provider>;
}
