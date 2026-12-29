import { lazy, Suspense, useEffect, useState } from "react";
import { JourneyPage } from "./journey/JourneyPage";

// The lab and the films boot a whole Postgres in the tab, so they only load when asked for.
const Lab = lazy(() => import("./App"));
const Watch = lazy(() => import("./watch/WatchPage"));

const place = () => (/^#(lab|learn)(\/|$)/.exec(window.location.hash)?.[1] ?? "journeys") as "lab" | "learn" | "journeys";

export function Root() {
  const [at, setAt] = useState(place);
  useEffect(() => {
    const sync = () => setAt(place());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  if (at === "journeys") return <JourneyPage />;
  return <Suspense fallback={null}>{at === "lab" ? <Lab /> : <Watch />}</Suspense>;
}
