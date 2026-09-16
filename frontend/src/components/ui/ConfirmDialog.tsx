import { AlertTriangle } from "lucide-react";
import { Dialog } from "./Dialog";
import { Button } from "./Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  danger = true,
  loading,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <div
          className={
            danger
              ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-100 text-danger-600"
              : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600"
          }
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <p className="font-bold text-ink-900">{title}</p>
          {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
        </div>
      </div>
    </Dialog>
  );
}
