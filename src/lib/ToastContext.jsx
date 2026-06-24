import { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) return { toast: () => {} }
  return ctx
}

const ICONS = {
  success: { Icon: CheckCircle, color: 'text-emerald-600' },
  error: { Icon: AlertTriangle, color: 'text-rose-600' },
  info: { Icon: Info, color: 'text-blue-600' },
  warning: { Icon: AlertTriangle, color: 'text-amber-600' },
}

let idCounter = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback((message, type = 'info', duration = 4000) => {
    const id = ++idCounter
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => remove(id), duration)
  }, [remove])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5 max-w-sm">
        {toasts.map((t) => {
          const { Icon, color } = ICONS[t.type] || ICONS.info
          return (
            <div
              key={t.id}
              className="flex items-start gap-3 bg-surface border border-brand px-4 py-3 animate-slide-in"
            >
              <Icon size={16} className={`${color} shrink-0 mt-0.5`} />
              <p className="font-mono text-xs text-ink leading-relaxed flex-1">{t.message}</p>
              <button onClick={() => remove(t.id)} className="text-neutral-400 hover:text-ink shrink-0">
                <X size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
