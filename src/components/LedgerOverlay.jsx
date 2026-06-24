import { useState, useEffect } from 'react'
import { X, Lock, Pencil, Trash2, Lock as FiscalLock } from 'lucide-react'
import { useLedger } from '../lib/LedgerContext'
import { formatCurrency, formatDate } from '../lib/format'

const TIME_WINDOW_MS = 30 * 60 * 1000
const FISCAL_LOCK_MS = 365 * 24 * 60 * 60 * 1000

const FILTERS = ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Half-Year', 'Yearly']

function remainingMs(createdAt, locked) {
  if (locked) return 0
  return Math.max(0, TIME_WINDOW_MS - (Date.now() - createdAt))
}

function fmtCountdown(ms) {
  const total = Math.ceil(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function withinFilter(txnDate, filter) {
  const d = new Date(txnDate)
  const now = new Date()
  const diff = now - d
  const day = 24 * 60 * 60 * 1000
  const ranges = {
    Daily: 1 * day,
    Weekly: 7 * day,
    Monthly: 30 * day,
    Quarterly: 90 * day,
    'Half-Year': 182 * day,
    Yearly: 365 * day,
  }
  return diff <= (ranges[filter] || Infinity)
}

function isFiscallyLocked(txnDate) {
  return Date.now() - new Date(txnDate).getTime() > FISCAL_LOCK_MS
}

export default function LedgerOverlay({ open, onClose, role, currency = 'NGN', dateFormat = 'DD/MM/YYYY' }) {
  const { transactions, editTransaction, deleteTransaction, lockTransaction } = useLedger()
  const [, force] = useState(0)
  const [filter, setFilter] = useState('Yearly')

  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])

  if (!open) return null

  const filtered = transactions.filter((t) => withinFilter(t.date, filter))

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-neutral-50 animate-fade-in">
      <header className="h-14 shrink-0 bg-surface border-b border-neutral-200 flex items-center justify-between px-6">
        <div>
          <h2 className="text-sm font-semibold text-ink">Historical Ledger</h2>
          <p className="text-[11px] text-muted">{filtered.length} of {transactions.length} entries · {filter} view</p>
        </div>
        <button onClick={onClose} className="text-neutral-400 hover:text-ink" aria-label="Close">
          <X size={20} />
        </button>
      </header>

      <div className="border-b border-neutral-200 bg-surface px-6 py-3">
        <div className="flex border border-neutral-200 w-fit">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 text-xs font-semibold transition-colors ${
                filter === f ? 'bg-brand text-white' : 'text-neutral-500 hover:text-ink'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {filter === 'Yearly' && (
            <div className="border border-neutral-300 bg-neutral-50 px-4 py-3 flex items-center gap-2 mb-5">
              <FiscalLock size={15} className="text-neutral-400 shrink-0" />
              <p className="text-xs text-muted">
                Fiscal Year Sealed: Past History Locked for Governance and Institutional Audit Integrity.
              </p>
            </div>
          )}

          <div className="surface">
            <div className="grid grid-cols-12 px-5 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
              <div className="col-span-2">Ref</div>
              <div className="col-span-2">Date</div>
              <div className="col-span-4">Description</div>
              <div className="col-span-2 text-right">Amount</div>
              <div className="col-span-1 text-center">Edit</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>
            <div className="divide-y divide-neutral-200">
              {filtered.map((t) => {
                const rem = remainingMs(t.createdAt, t.locked)
                const editable = rem > 0 && !t.locked && !isFiscallyLocked(t.date)
                return (
                  <div key={t.id} className="grid grid-cols-12 px-5 py-3 items-center text-sm">
                    <div className="col-span-2 font-mono text-xs text-neutral-600">{t.id}</div>
                    <div className="col-span-2 font-mono text-xs text-neutral-600">{formatDate(t.date, dateFormat)}</div>
                    <div className="col-span-4 text-ink flex items-center gap-1.5">
                      {isFiscallyLocked(t.date) && <Lock size={11} className="text-neutral-400" />}
                      {t.description}
                    </div>
                    <div className={`col-span-2 text-right font-mono text-xs ${t.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {formatCurrency(t.amount, currency)}
                    </div>
                    <div className="col-span-1 text-center">
                      {isFiscallyLocked(t.date) ? (
                        <Lock size={13} className="text-neutral-300 mx-auto" />
                      ) : t.locked || rem === 0 ? (
                        <Lock size={13} className="text-neutral-400 mx-auto" />
                      ) : (
                        <span className="font-mono text-[10px] text-amber-700">{fmtCountdown(rem)}</span>
                      )}
                    </div>
                    <div className="col-span-1 flex justify-end gap-2">
                      {editable ? (
                        <>
                          <button
                            onClick={() => editTransaction(t.id, { description: `${t.description} (edited)` })}
                            className="text-neutral-400 hover:text-brand"
                            aria-label="Edit"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => deleteTransaction(t.id)}
                            className="text-neutral-400 hover:text-rose-600"
                            aria-label="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      ) : (
                        <Lock size={13} className="text-neutral-300" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          {role === 'admin' && (
            <p className="text-xs text-muted mt-5">
              Need to correct a locked transaction? Create an official Correction Journal Entry referencing the original TXN ID.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
