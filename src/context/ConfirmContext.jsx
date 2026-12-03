import { createContext, useCallback, useRef, useState } from 'react'
import { Modal } from '../components/ui/Modal'
import { Button } from '../components/ui/Button'

export const ConfirmContext = createContext(null)

const DEFAULTS = {
  title: 'Are you sure?',
  description: '',
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
  tone: 'primary',
}

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null)
  const dialogRef = useRef(null)

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      if (dialogRef.current) dialogRef.current.resolve(false)

      const next = { ...DEFAULTS, ...options }
      dialogRef.current = { ...next, resolve }
      setDialog(next)
    })
  }, [])

  const close = useCallback((result) => {
    const current = dialogRef.current
    dialogRef.current = null
    setDialog(null)
    current?.resolve(result)
  }, [])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(dialog)}
        onClose={() => close(false)}
        title={dialog?.title}
        description={dialog?.description}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              {dialog?.cancelLabel}
            </Button>
            <Button
              variant={dialog?.tone === 'danger' ? 'danger' : 'primary'}
              onClick={() => close(true)}
            >
              {dialog?.confirmLabel}
            </Button>
          </>
        }
      />
    </ConfirmContext.Provider>
  )
}
