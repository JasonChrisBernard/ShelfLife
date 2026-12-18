import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Button, Icon, Modal } from "../ui";

const SIDE_ITEMS_LEFT = [
  { to: "/dashboard", label: "Dashboard", icon: "home" },
  { to: "/", end: true, label: "Pantry", icon: "pantry" },
];
const SIDE_ITEMS_RIGHT = [{ to: "/use-first", label: "Use First", icon: "hourglass" }];
const MORE_ITEMS = [
  { to: "/history", label: "Food History", icon: "history" },
  { to: "/analytics", label: "Analytics", icon: "chart" },
  { to: "/ai", label: "AI Assistant", icon: "sparkle" },
  { to: "/profile", label: "Profile and settings", icon: "user" },
];

function TabLink({ item }) {
  return (
    <NavLink to={item.to} end={item.end} className="app-tab">
      <span className="app-tab__icon">
        <Icon name={item.icon} size={22} />
      </span>
      <span className="app-tab__label">{item.label}</span>
    </NavLink>
  );
}

/** Mobile frosted bottom bar: raised Scan Food button and a More sheet for the remaining destinations. */
function BottomNav({ user, onLogout }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { pathname } = useLocation();
  const moreActive = MORE_ITEMS.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));

  return (
    <>
      <nav className="app-bottom-nav" aria-label="Main">
        <ul>
          {SIDE_ITEMS_LEFT.map((item) => (
            <li key={item.to}>
              <TabLink item={item} />
            </li>
          ))}
          <li className="app-bottom-nav__scan">
            <NavLink to="/scan" className="app-scan-button" aria-label="Scan Food">
              <Icon name="scan" size={28} strokeWidth={2} />
            </NavLink>
          </li>
          {SIDE_ITEMS_RIGHT.map((item) => (
            <li key={item.to}>
              <TabLink item={item} />
            </li>
          ))}
          <li>
            <button
              type="button"
              className={`app-tab${moreActive ? " app-tab--current" : ""}`}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              aria-current={moreActive ? "page" : undefined}
              onClick={() => setMoreOpen(true)}
            >
              <span className="app-tab__icon">
                <Icon name="menu" size={22} />
              </span>
              <span className="app-tab__label">More</span>
            </button>
          </li>
        </ul>
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="More" placement="bottom">
        <ul className="app-more-list">
          {MORE_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} className="app-more-link" onClick={() => setMoreOpen(false)}>
                <Icon name={item.icon} size={22} />
                {item.label}
                <Icon name="chevron-right" size={18} className="app-more-link__chevron" />
              </NavLink>
            </li>
          ))}
        </ul>
        <p className="app-more-user">Signed in as {user?.name}</p>
        <Button
          variant="secondary"
          fullWidth
          icon="logout"
          onClick={() => {
            setMoreOpen(false);
            onLogout();
          }}
        >
          Sign out
        </Button>
      </Modal>
    </>
  );
}

export default BottomNav;
