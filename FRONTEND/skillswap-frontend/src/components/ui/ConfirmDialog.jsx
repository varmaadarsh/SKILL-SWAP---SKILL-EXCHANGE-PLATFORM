import Modal from "./Modal.jsx"

const ConfirmDialog = ({
  open,
  title = "Are you sure?",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) => (
  <Modal open={open} onClose={onCancel} title={title} size="sm">
    {message && <p className="font-body text-sm text-moss mb-6">{message}</p>}
    <div className="flex items-center justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        disabled={loading}
        className="px-4 py-2 rounded-lg border border-paper-dim font-body text-sm text-ink hover:bg-paper transition-colors disabled:opacity-50"
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={loading}
        className={`px-4 py-2 rounded-lg font-body text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
          danger ? "bg-red-600 hover:bg-red-700" : "bg-coral hover:bg-coral-dim"
        }`}
      >
        {loading ? "Working…" : confirmLabel}
      </button>
    </div>
  </Modal>
)

export default ConfirmDialog
