import { lazy, Suspense, useEffect, useState } from "react";
import { JourneyPage } from "./journey/JourneyPage";

// The lab boots a whole Postgres in the tab, so it only loads when asked for.
const Lab = lazy(() => import("./App"));

const inLab = () => window.location.hash === "#lab";

export function Root() {
  const [lab, setLab] = useState(inLab);
  useEffect(() => {
    const sync = () => setLab(inLab());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return lab ? (
    <Suspense fallback={null}>
      <Lab />
    </Suspense>
  ) : (
    <JourneyPage />
  );
}
