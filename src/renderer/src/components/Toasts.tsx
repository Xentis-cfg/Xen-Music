import { useEffect } from 'react'
import type { JSX } from 'react'
import { useI18n } from '../lib/i18n'
import { AlertIcon, CheckIcon, CloseIcon } from './Icons'

export type ToastKind = 'info' | 'success' | 'error'

export interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

interface ToastsProps {
  toasts: ToastItem[]
  onDismiss: (id: number) => void
}

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }): JSX.Element {
  const { t } = useI18n()
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.kind === 'error' ? 7000 : 4200)
    return () => window.clearTimeout(timer)
  }, [toast.id, toast.kind, onDismiss])

  return (
    <div className={`toast ${toast.kind}`}>
      <span className="toast-icon">
        {toast.kind === 'success' ? (
          <CheckIcon size={16} />
        ) : toast.kind === 'error' ? (
          <AlertIcon size={16} />
        ) : (
          <AlertIcon size={16} />
        )}
      </span>
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button className="toast-close" onClick={() => onDismiss(toast.id)} aria-label={t('add.close')}>
        <CloseIcon size={14} />
      </button>
    </div>
  )
}

export function Toasts({ toasts, onDismiss }: ToastsProps): JSX.Element {
  return (
    <div className="toasts">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
