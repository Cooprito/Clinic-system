import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn'

let lockCount = 0
let originalBodyOverflow = ''
const modalStack = []

const FOCUSABLE =
  'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  className,
  children,
  footer,
}) {
  const titleId = useId()
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined

    modalStack.push(titleId)

    if (lockCount === 0) {
      originalBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    lockCount += 1

    const previousActiveElement = document.activeElement

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (modalStack[modalStack.length - 1] !== titleId) return
      event.preventDefault()
      event.stopPropagation()
      onCloseRef.current?.()
    }

    document.addEventListener('keydown', handleKeyDown)

    const focusTimer = setTimeout(() => {
      const panel = panelRef.current
      if (!panel) return
      const firstFocusable = panel.querySelector(FOCUSABLE)
      ;(firstFocusable || panel).focus()
    }, 20)

    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown)

      const stackIndex = modalStack.indexOf(titleId)
      if (stackIndex >= 0) modalStack.splice(stackIndex, 1)

      lockCount = Math.max(0, lockCount - 1)
      if (lockCount === 0) document.body.style.overflow = originalBodyOverflow

      if (previousActiveElement instanceof HTMLElement && document.contains(previousActiveElement)) {
        previousActiveElement.focus()
      }
    }
  }, [open, titleId])

  if (!open) return null

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.()
      }}
    >
      <div
        ref={panelRef}
        className={cn('modal', `modal--${size}`, className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
      >
        <header className="modal__header">
          <div className="modal__heading">
            {title ? (
              <h2 id={titleId} className="modal__title">
                {title}
              </h2>
            ) : null}
            {description ? <p className="modal__description">{description}</p> : null}
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </header>

        {children ? <div className="modal__body">{children}</div> : null}
        {footer ? <footer className="modal__footer">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  )
}
