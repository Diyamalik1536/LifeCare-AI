import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./Modal.css";

// Generic accessible modal: Esc / backdrop click closes, focus returns on close.
function Modal({ open, title, onClose, children, footer }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  // keep the latest onClose without re-running the focus effect on every render
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = document.activeElement;
    const handleKey = (event) => {
      if (event.key === "Escape") onCloseRef.current?.();
    };

    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="lc-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className="lc-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lc-modal-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <div className="lc-modal-header">
          <h2 id="lc-modal-title">{title}</h2>
          <button type="button" className="lc-modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="lc-modal-body">{children}</div>
        {footer && <div className="lc-modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export default Modal;