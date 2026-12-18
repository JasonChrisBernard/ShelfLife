import { Link } from "react-router-dom";
import { Icon, LogoMark } from "../ui";
import UserMenu from "./UserMenu";
import { getRouteMeta } from "./navConfig";

/** Header: page title + context, primary Add Food action, account menu. */
function TopBar({ pathname, user, onLogout }) {
  const meta = getRouteMeta(pathname);

  return (
    <header className={`app-topbar${meta.ownsHeader ? " app-topbar--minimal" : ""}`}>
      <LogoMark size={36} />
      <div className="app-topbar__text">
        <p className="app-topbar__title">{meta.ownsHeader ? "ShelfLife" : meta.title}</p>
        {meta.subtitle && <p className="app-topbar__subtitle">{meta.subtitle}</p>}
      </div>
      <div className="app-topbar__actions">
        <Link to="/scan" className="ui-btn ui-btn--primary app-topbar__add">
          <Icon name="plus" size={20} />
          Add Food
        </Link>
        <UserMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  );
}

export default TopBar;
