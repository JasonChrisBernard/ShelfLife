import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./styles/index.css";

import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

import "./index.css";

import { preloadCurrentRoute, prefetchScannerOnIntent } from "./routes/lazyPages";
import RoutePreloadGate from "./routes/RoutePreloadGate.jsx";

// The page for this address downloads while the app starts and checks the session.
const routeReady = preloadCurrentRoute();
prefetchScannerOnIntent();


createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <RoutePreloadGate ready={routeReady}>
        <App />
      </RoutePreloadGate>
    </AuthProvider>
  </StrictMode>
);