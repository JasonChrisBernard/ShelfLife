import { Children, useCallback, useRef, useState } from "react";
import { useDismiss } from "../layout/useDismiss";
import { Icon } from "../ui";

/** One compact button that opens the existing manual-entry actions. The actions themselves are unchanged. */
function ManualMenu({ children }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const toggleRef = useRef(null);

  const close = useCallback((fromKeyboard) => {
    setOpen(false);
    if (fromKeyboard === true) toggleRef.current?.focus();
  }, []);
  useDismiss(rootRef, open, close);

  if (Children.toArray(children).length === 0) return null;

  return (
    <div className="scanner-manual-menu" ref={rootRef}>
      <button ref={toggleRef} type="button" className="scanner-manual-menu__toggle" aria-label="Manual entry" title="Manual entry" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name="pencil" size={20} />
        <span>Manual</span>
      </button>
      {/* Choosing an action closes the menu; its own handler runs first. */}
      <div className="scanner-manual" hidden={!open} onClick={() => setOpen(false)}>
        {children}
      </div>
    </div>
  );
}

export default ManualMenu;
