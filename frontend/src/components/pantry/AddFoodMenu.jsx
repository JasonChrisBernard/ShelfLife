import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Icon } from "../ui";
import { useDismiss } from "../layout/useDismiss";

/**
 * Add Food split action. "Scan food" opens the existing /scan route (barcode, AI product and expiry modes live
 * there); "Add food manually" opens the manual form. Nothing here registers food itself.
 */
function AddFoodMenu({ onManual }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  const close = useCallback((returnFocus) => {
    setOpen(false);
    if (returnFocus === true) triggerRef.current?.focus();
  }, []);

  useDismiss(wrapperRef, open, close);

  // Keyboard users land on the first option when the menu opens.
  useEffect(() => {
    if (open) menuRef.current?.querySelector('[role="menuitem"]')?.focus();
  }, [open]);

  const move = (event) => {
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const index = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length].focus();
    }
  };

  return (
    <div className="add-food-menu" ref={wrapperRef}>
      <Button
        ref={triggerRef}
        icon="plus"
        iconEnd={open ? "chevron-up" : "chevron-down"}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Add Food
      </Button>

      {open && (
        <div className="add-food-menu__popover ui-glass ui-glass--strong ui-pad-none" id={menuId} role="menu" aria-label="Add food" ref={menuRef} onKeyDown={move}>
          <Link to="/scan" role="menuitem" className="add-food-menu__item" onClick={() => setOpen(false)}>
            <span className="add-food-menu__icon">
              <Icon name="scan" size={22} />
            </span>
            <span>
              <strong>Scan food</strong>
              <small>Barcode, AI product photo or expiry date</small>
            </span>
          </Link>
          <button
            type="button"
            role="menuitem"
            className="add-food-menu__item"
            onClick={() => {
              setOpen(false);
              onManual();
            }}
          >
            <span className="add-food-menu__icon">
              <Icon name="pencil" size={22} />
            </span>
            <span>
              <strong>Add food manually</strong>
              <small>Type the details yourself</small>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

export default AddFoodMenu;
