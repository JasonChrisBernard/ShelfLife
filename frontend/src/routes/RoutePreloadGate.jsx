import { useEffect, useState } from "react";
import { BrandLoader } from "../components/ui";

/**
 * Holds the first screen on the brand loader until the page for the opened address has downloaded. Without this, React
 * would commit an empty "loading" state and then wait about a third of a second before showing the page.
 */
function RoutePreloadGate({ ready, children }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    let live = true;
    ready.then(() => live && setDone(true));
    return () => {
      live = false;
    };
  }, [ready]);
  return done ? children : <BrandLoader fullscreen label="Loading ShelfLife" />;
}

export default RoutePreloadGate;
