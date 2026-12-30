import { createContext, useContext, useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { usePreference } from "./preferences";

export type MotionMode = "system" | "full" | "reduced";

const media = window.matchMedia("(prefers-reduced-motion: reduce)");
const readMotion = () => media.matches;
function subscribe(listener: () => void) {
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

const Context = createContext<{
  mode: MotionMode;
  setMode: (mode: MotionMode) => void;
  reduced: boolean;
} | null>(null);

export function useSiteMotion() {
  const value = useContext(Context);
  if (!value) throw new Error("SiteMotion provider is missing.");
  return value;
}

export function SiteMotion({children}: {children: ReactNode}) {
  const [mode, setMode] = usePreference<MotionMode>("motion", "system", "localStorage",
    v => v === "system" || v === "full" || v === "reduced");
  const systemReduced = useSyncExternalStore(subscribe, readMotion);
  const reduced = mode === "system" ? systemReduced : mode === "reduced";

  // CSS, the carousel timer and Motion components follow the same choice.
  useLayoutEffect(() => {
    document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  }, [reduced]);

  return <Context.Provider value={{mode, setMode, reduced}}>
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>{children}</MotionConfig>
  </Context.Provider>;
}
