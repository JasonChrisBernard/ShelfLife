import { NavLink } from "react-router-dom";
import { Avatar, Button, Logo, LogoMark, ProduceIllustration, Icon } from "../ui";
import { NAV_ITEMS } from "./navConfig";

/** Desktop frosted-glass sidebar. Collapses to an icon rail; labels stay available to assistive tech. */
function Sidebar({ collapsed, onToggle, user, onLogout }) {
  return (
    <aside className={`app-sidebar${collapsed ? " app-sidebar--collapsed" : ""}`} aria-label="Sidebar">
      <div className="app-sidebar__brand">
        {collapsed ? <LogoMark size={44} title="ShelfLife" /> : <Logo size={44} tagline="Smart Food Management" />}
      </div>

      <nav aria-label="Primary" className="app-sidebar__nav">
        <ul>
          {NAV_ITEMS.filter((item) => !item.hidden).map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className="app-nav__link" title={collapsed ? item.label : undefined}>
                <Icon name={item.icon} size={22} />
                <span className="app-nav__label">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <ProduceIllustration className="app-sidebar__art" />

      <div className="app-sidebar__user">
        <Avatar name={user?.name} />
        <div className="app-sidebar__user-text">
          <p className="app-sidebar__user-name" title={user?.name}>{user?.name}</p>
          <p className="app-sidebar__user-role">Signed in</p>
        </div>
        <Button variant="icon" size="sm" icon="logout" aria-label="Sign out" title="Sign out" onClick={onLogout} />
      </div>

      <button
        type="button"
        className="app-sidebar__toggle"
        onClick={onToggle}
        aria-pressed={collapsed}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={18} />
      </button>
    </aside>
  );
}

export default Sidebar;
