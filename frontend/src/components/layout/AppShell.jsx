import { useEffect, useState } from "react";
import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSignOut } from "../../hooks/useSignOut";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import BottomNav from "./BottomNav";
import RouteFallback from "./RouteFallback";
import { getRouteMeta } from "./navConfig";

const COLLAPSE_KEY = "shelflife.sidebarCollapsed";

function readCollapsed() {
  try {
    const stored = window.localStorage.getItem(COLLAPSE_KEY);
    if (stored !== null) return stored === "1";
  } catch {
    // storage unavailable: fall through to the viewport default
  }
  return window.innerWidth < 1200;
}

/**
 * Layout for protected pages: sidebar (desktop), header, content area, bottom bar (mobile).
 * The scanner route is full-bleed: it keeps its own dark camera UI and controls.
 */
function AppShell() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const logoutUser = useSignOut();
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const meta = getRouteMeta(pathname);

  useEffect(() => {
    document.title = `${meta.title} | ShelfLife`;
  }, [meta.title]);

  const toggleSidebar = () => {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, value ? "0" : "1");
      } catch {
        // preference just won't persist
      }
      return !value;
    });
  };

  if (pathname === "/scan" || pathname.startsWith("/scan/")) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <Outlet />
      </Suspense>
    );
  }

  return (
    <div className="app-shell">
      <a className="app-skip-link" href="#main-content">
        Skip to content
      </a>

      <Sidebar collapsed={collapsed} onToggle={toggleSidebar} user={user} onLogout={logoutUser} />

      <div className="app-shell__main">
        <TopBar pathname={pathname} user={user} onLogout={logoutUser} />
        <div id="main-content" className="app-shell__content" tabIndex={-1}>
          <div key={pathname} className="app-shell__page">
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </div>
      </div>

      <BottomNav user={user} onLogout={logoutUser} />
    </div>
  );
}

export default AppShell;
