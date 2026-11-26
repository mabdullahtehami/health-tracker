import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, Info, X } from 'lucide-react'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const push = useCallback((message, kind = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((list) => [...list, { id, message, kind }])
    setTimeout(
      () => setToasts((list) => list.filter((t) => t.id !== id)),
      3000,
    )
  }, [])

  const dismiss = (id) =>
    setToasts((list) => list.filter((t) => t.id !== id))

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toast-stack">
        {toasts.map((t) => (
          <button
            key={t.id}
            className={`toast toast-${t.kind}`}
            onClick={() => dismiss(t.id)}
          >
            {t.kind === 'ok' ? (
              <CheckCircle2 size={17} />
            ) : (
              <Info size={17} />
            )}
            <span>{t.message}</span>
            <X size={15} className="toast-x" />
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
