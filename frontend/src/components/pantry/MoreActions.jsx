import { useCallback, useId, useRef, useState } from "react";
import { Button, Icon, Modal } from "../ui";
import { useDismiss } from "../layout/useDismiss";
import { useMediaQuery } from "../../hooks/useMediaQuery";

/**
 * Overflow actions for a food: a popover on larger screens and a bottom sheet on phones.
 * `items`: [{ key, label, icon, tone, onSelect }]
 */
function MoreActions({ name, items }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();
  const compact = useMediaQuery("(max-width: 639px)");

  const close = useCallback((returnFocus) => {
    setOpen(false);
    if (returnFocus === true) triggerRef.current?.focus();
  }, []);

  useDismiss(wrapperRef, open && !compact, close);

  const choose = (item) => {
    setOpen(false);
    item.onSelect();
  };

  return (
    <div className="more-actions" ref={wrapperRef}>
      <Button
        ref={triggerRef}
        variant="icon"
        size="sm"
        icon="more"
        aria-label={`More actions for ${name}`}
        aria-haspopup={compact ? "dialog" : "menu"}
        aria-expanded={open}
        aria-controls={open && !compact ? menuId : undefined}
        title="More actions"
        onClick={() => setOpen((value) => !value)}
      />

      {open && !compact && (
        <div className="more-actions__menu ui-glass ui-glass--strong ui-pad-none" id={menuId} role="menu" aria-label={`Actions for ${name}`}>
          {items.map((item, index) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              className={`more-actions__item${item.tone === "danger" ? " more-actions__item--danger" : ""}`}
              autoFocus={index === 0}
              onClick={() => choose(item)}
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </button>
          ))}
        </div>
      )}

      <Modal open={open && compact} onClose={() => setOpen(false)} title={name} placement="bottom">
        <div className="more-actions__sheet">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`more-actions__item more-actions__item--sheet${item.tone === "danger" ? " more-actions__item--danger" : ""}`}
              onClick={() => choose(item)}
            >
              <Icon name={item.icon} size={20} />
              {item.label}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export default MoreActions;
