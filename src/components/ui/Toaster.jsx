import { createPortal } from 'react-dom'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../../utils/cn'

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

export function Toaster({ toasts, onDismiss }) {
  if (!toasts.length) return null

  return createPortal(
    <div className="toaster" role="region" aria-label="Notifications">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.variant] || Info
        return (
          <div
            key={toast.id}
            className={cn('toast', `toast--${toast.variant}`)}
            role="status"
            aria-live="polite"
          >
            <Icon size={18} aria-hidden="true" />
            <span className="toast__message">{toast.message}</span>
            <button
              type="button"
              className="toast__close"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        )
      })}
    </div>,
    document.body,
  )
}
