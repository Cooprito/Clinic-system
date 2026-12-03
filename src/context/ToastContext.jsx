import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Toaster } from '../components/ui/Toaster'

export const ToastContext = createContext(null)

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback(
    (message, variant = 'info', duration) => {
      const id = makeId()
      const toast = { id, message: String(message), variant }

      setToasts((current) => [...current.slice(-3), toast])

      const timer = setTimeout(
        () => dismiss(id),
        duration ?? (variant === 'error' ? 6500 : 4000),
      )
      timers.current.set(id, timer)

      return id
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  const toast = useMemo(
    () => ({
      show: push,
      success: (message, duration) => push(message, 'success', duration),
      error: (message, duration) => push(message, 'error', duration),
      info: (message, duration) => push(message, 'info', duration),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Toaster toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}
