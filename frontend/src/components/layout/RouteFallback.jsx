import { useEffect, useState } from "react";
import { BrandLoader } from "../ui";

/** Loading state for a page that is still downloading. It appears only if that takes a moment, so quick loads do not flash. */
function RouteFallback({ delay = 200 }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShow(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  return show ? <BrandLoader label="Loading page" className="app-route-loading" /> : null;
}

export default RouteFallback;
