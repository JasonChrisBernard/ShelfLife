import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Icon } from "../ui";
import { useDismiss } from "./useDismiss";

/** Avatar dropdown in the header: shows who is signed in and offers Sign out. */
function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  const close = useCallback((returnFocus) => {
    setOpen(false);
    if (returnFocus === true) triggerRef.current?.focus();
  }, []);

  useDismiss(wrapperRef, open, close);

  // Opening the menu moves focus to its first item.
  useEffect(() => {
    if (open) wrapperRef.current?.querySelector('[role="menuitem"]')?.focus();
  }, [open]);

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown" && !open) {
      event.preventDefault();
      setOpen(true);
    }
  };

  // Up and Down move between the menu items.
  const handleMenuKeyDown = (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = [...event.currentTarget.querySelectorAll('[role="menuitem"]')];
    const step = event.key === "ArrowDown" ? 1 : -1;
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length]?.focus();
  };

  return (
    <div className="app-user-menu" ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        className="app-user-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${user?.name || "user"}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={handleTriggerKeyDown}
      >
        <Avatar name={user?.name} size="sm" />
        <span className="app-user-menu__name">{user?.name}</span>
        <Icon name="chevron-down" size={16} className="app-user-menu__chevron" />
      </button>

      {open && (
        <div className="app-user-menu__popover ui-glass ui-glass--strong ui-pad-none" id={menuId} role="menu" aria-label="Account" onKeyDown={handleMenuKeyDown}>
          <div className="app-user-menu__who">
            <Avatar name={user?.name} />
            <div>
              <p className="app-user-menu__who-name">{user?.name}</p>
              {user?.email && <p className="app-user-menu__who-email">{user.email}</p>}
            </div>
          </div>
          <Link to="/profile" role="menuitem" className="app-user-menu__item" onClick={() => close()}>
            <Icon name="user" size={18} />
            Profile and settings
          </Link>
          <button
            type="button"
            role="menuitem"
            className="app-user-menu__item"
            onClick={() => {
              close();
              onLogout();
            }}
          >
            <Icon name="logout" size={18} />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default UserMenu;
