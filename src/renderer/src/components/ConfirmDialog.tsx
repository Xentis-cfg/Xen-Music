import type { JSX } from 'react'
import { useI18n } from '../lib/i18n'
import { AlertIcon } from './Icons'

export interface ConfirmOptions {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
}

interface ConfirmDialogProps {
  options: ConfirmOptions | null
  onClose: () => void
}

export function ConfirmDialog({ options, onClose }: ConfirmDialogProps): JSX.Element | null {
  const { t } = useI18n()
  if (!options) return null

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal" style={{ width: 'min(440px, 100%)' }} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 0,
                display: 'grid',
                placeItems: 'center',
                background: options.danger ? 'rgba(248,113,113,.14)' : 'var(--gradient-soft)',
                color: options.danger ? 'var(--danger)' : 'var(--accent-2)'
              }}
            >
              <AlertIcon size={16} />
            </span>
            <div className="modal-title">{options.title}</div>
          </div>
        </div>
        {options.message && (
          <div className="modal-body" style={{ color: 'var(--muted)' }}>
            {options.message}
          </div>
        )}
        <div className="modal-foot" style={{ justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn btn-soft" onClick={onClose}>
            {options.cancelLabel ?? t('confirm.cancel')}
          </button>
          <button
            className={`btn ${options.danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => {
              options.onConfirm()
              onClose()
            }}
          >
            {options.confirmLabel ?? t('confirm.ok')}
          </button>
        </div>
      </div>
    </div>
  )
}
