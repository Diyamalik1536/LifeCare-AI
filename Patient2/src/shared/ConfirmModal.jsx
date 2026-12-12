import Modal from "./Modal";

// Yes / No confirmation dialog. tone="danger" makes the confirm button red.
function ConfirmModal({
  open,
  title,
  message,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Go Back",
  tone = "primary",
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="lc-btn lc-btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`lc-btn ${tone === "danger" ? "lc-btn-danger" : "lc-btn-primary"}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {message && <p className="lc-modal-text">{message}</p>}
      {children}
    </Modal>
  );
}

export default ConfirmModal;