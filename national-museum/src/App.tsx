import GuardianTour from "./components/GuardianTour";
import { lazy, Suspense, useState } from "react";
import { useMuseum } from "./store";
import { Guide, SecretRoom, SimpleList } from "./components/UI";
const Museum3D = lazy(() => import("./components/Museum3D")); // code splitting : Three.js chargé à la demande

export default function App() {
  const {
    simple,
    setSimple,
    dark,
    setDark,
    contrast,
    setContrast,
    setSecret,
    live,
  } = useMuseum();
  const [guide, setGuide] = useState(false);
  const Btn = ({ on, children }: { on: () => void; children: string }) => (
    <button onClick={on} className="px-2 py-1 rounded glass text-xs">
      {children}
    </button>
  );
  return (
    <div
      className={`h-full flex flex-col ${dark ? "dark-mode" : ""} ${contrast ? "contrast" : ""}`}
    >
      <header className="flex items-center gap-2 px-4 py-2 z-10">
        <b>
          Mémoires <span className="text-brass-500">2046</span>
        </b>
        <div className="ml-auto flex gap-1">
          <Btn on={() => setSimple(!simple)}>
            {simple ? "Visite 3D" : "Liste"}
          </Btn>
          <Btn on={() => setDark(!dark)}>Sombre</Btn>
          <Btn on={() => setContrast(!contrast)}>Contraste</Btn>
        </div>
      </header>
      <GuardianTour />
      <div className="sr-only" aria-live="polite">
        {live}
      </div>
      {simple ? (
        <SimpleList />
      ) : (
        <div className="relative flex-1 min-h-0">
          <Suspense fallback={<p className="p-8">Chargement du musée…</p>}>
            <Museum3D />
          </Suspense>
          {guide && (
            <div className="absolute bottom-12 left-3 z-20">
              <Guide />
            </div>
          )}
        </div>
      )}
      <SecretRoom />
    </div>
  );
}
