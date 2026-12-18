import { createElement, lazy, useState } from "react";

// Each page is its own chunk, so the first screen only downloads what it shows. The scanner (camera, barcode and OCR
// libraries) and the charts are the heaviest and are only fetched when those pages are opened.
const chunks = {
  Pantry: () => import("../pages/Pantry"),
  Dashboard: () => import("../pages/Dashboard"),
  UseFirst: () => import("../pages/UseFirst"),
  History: () => import("../pages/History"),
  Analytics: () => import("../pages/Analytics"),
  AIChat: () => import("../pages/AIChat"),
  Profile: () => import("../pages/Profile"),
  ScanFood: () => import("../pages/ScanFood"),
  Login: () => import("../pages/Login"),
  Register: () => import("../pages/Register"),
  ForgotPassword: () => import("../pages/ForgotPassword"),
  ResetPassword: () => import("../pages/ResetPassword"),
  VerifyOtp: () => import("../pages/VerifyOtp"),
};

// React.lazy always suspends on its first render, even when the module has already arrived, and React then waits about a
// third of a second before showing the page. So a page remembers its module once loaded (the preload at startup, or an
// earlier visit) and a new instance renders it directly. The choice is made once per instance, so it never remounts.
const loaded = new Map();
export const loaders = Object.fromEntries(
  Object.entries(chunks).map(([name, load]) => [
    name,
    () =>
      load().then((module) => {
        loaded.set(name, module.default);
        return module;
      }),
  ]),
);

function lazyPage(name) {
  const Lazy = lazy(loaders[name]);
  return function Page(props) {
    const [Impl] = useState(() => loaded.get(name) ?? Lazy);
    return createElement(Impl, props);
  };
}

export const pages = Object.fromEntries(Object.keys(loaders).map((name) => [name, lazyPage(name)]));

// Pages worth fetching quietly once the first screen is up. The scanner is left out: it is large and used less often.
const PREFETCH = ["Dashboard", "Pantry", "UseFirst", "History", "AIChat", "Analytics", "Profile"];

/** After the first screen has settled, fetch the other pages when the browser is idle (never on data saver). */
export function prefetchPages() {
  if (typeof window === "undefined" || navigator.connection?.saveData) return;
  const run = () => PREFETCH.forEach((name) => loaders[name]().catch(() => {}));
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2000);
}

const BY_PATH = [
  [/^\/$/, "Pantry"],
  [/^\/dashboard\/?$/, "Dashboard"],
  [/^\/use-first\/?$/, "UseFirst"],
  [/^\/history\/?$/, "History"],
  [/^\/analytics\/?$/, "Analytics"],
  [/^\/ai\/?$/, "AIChat"],
  [/^\/profile\/?$/, "Profile"],
  [/^\/scan(\/|$)/, "ScanFood"],
  [/^\/login\/?$/, "Login"],
  [/^\/register\/?$/, "Register"],
  [/^\/forgot-password\/?$/, "ForgotPassword"],
  [/^\/reset-password\//, "ResetPassword"],
  [/^\/verify-otp\/?$/, "VerifyOtp"],
];

/** Start downloading the page for the address that was opened right away, in parallel with the app starting up. Resolves when it has arrived (or failed: the page then reports its own error). */
export function preloadCurrentRoute() {
  const hit = BY_PATH.find(([pattern]) => pattern.test(window.location.pathname));
  return hit ? loaders[hit[1]]().then(() => undefined, () => undefined) : Promise.resolve();
}

/** Pointing at or touching a link to the scanner fetches it ahead of the click (it is left out of the idle prefetch). */
export function prefetchScannerOnIntent() {
  const warm = (event) => {
    if (event.target instanceof Element && event.target.closest('a[href="/scan"]')) loaders.ScanFood().catch(() => {});
  };
  document.addEventListener("pointerover", warm, { passive: true });
  document.addEventListener("touchstart", warm, { passive: true });
  document.addEventListener("focusin", warm);
}
