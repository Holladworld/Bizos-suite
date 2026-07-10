import { useState, useMemo } from 'react'
import { ShieldCheck, ChevronRight, ShieldAlert, Search, ArrowLeft } from 'lucide-react'
import { auditLogs } from '../data/seed'
import { formatDate } from '../lib/format'

const fmtTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

export default function AuditLogs({ onNavigate }) {
  const [expanded, setExpanded] = useState(null)
  const [verified, setVerified] = useState(true)
  const [checking, setChecking] = useState(false)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return auditLogs
    return auditLogs.filter((l) =>
      [l.actor, l.action, l.summary, l.entity, l.hash]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [query])

  const handleVerify = () => {
    setChecking(true)
    setVerified(false)
    setTimeout(() => {
      setChecking(false)
      setVerified(true)
    }, 900)
  }

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          {onNavigate && (
            <button onClick={() => onNavigate('dashboard')} className="btn-ghost text-xs flex items-center gap-1.5 mb-4">
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
          )}
          <h1 className="text-2xl font-bold text-ink">Audit Logs</h1>
          <p className="text-sm text-muted mt-1">Immutable chain of every governance-critical action.</p>
        </div>
        <div className="flex items-center gap-3">
          {verified ? (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 border border-emerald-300 bg-emerald-50 text-emerald-700 text-xs font-semibold">
              <ShieldCheck size={14} /> Chain Integrity Status: VERIFIED
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 border border-amber-300 bg-amber-50 text-amber-700 text-xs font-semibold">
              <ShieldAlert size={14} /> Verifying chain…
            </span>
          )}
          <button onClick={handleVerify} className="btn-primary text-xs" disabled={checking}>
            {checking ? 'Verifying…' : 'Verify Chain Integrity'}
          </button>
        </div>
      </div>

      <div className="surface">
        <div className="px-6 py-4 border-b border-neutral-200">
          <div className="relative max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input-flat pl-9"
              placeholder="Search actions, keywords, or staff names"
            />
          </div>
        </div>
        <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
          <div className="col-span-2">Timestamp</div>
          <div className="col-span-2">Actor</div>
          <div className="col-span-2">Action</div>
          <div className="col-span-5">Summary</div>
          <div className="col-span-1 text-right"></div>
        </div>
        <div className="divide-y divide-neutral-200">
          {filtered.map((log) => {
            const isOpen = expanded === log.id
            return (
              <div key={log.id}>
                <button
                  onClick={() => setExpanded(isOpen ? null : log.id)}
                  className="w-full grid grid-cols-12 px-6 py-4 text-sm text-left hover:bg-neutral-50 transition-colors items-center"
                >
                  <div className="col-span-2 font-mono text-xs text-neutral-600">{fmtTime(log.timestamp)}</div>
                  <div className="col-span-2 text-ink">{log.actor}</div>
                  <div className="col-span-2 font-mono text-xs text-brand">{log.action}</div>
                  <div className="col-span-5 text-ink">{log.summary}</div>
                  <div className="col-span-1 flex justify-end">
                    <ChevronRight
                      size={16}
                      className={`text-neutral-400 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                    />
                  </div>
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 bg-neutral-50/60 animate-fade-in">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                      <JsonBlock title="Old Data" data={log.old_data} />
                      <JsonBlock title="New Data" data={log.new_data} />
                    </div>
                    <div className="flex flex-wrap gap-x-8 gap-y-1 mt-4 text-xs font-mono text-neutral-500">
                      <span>Entity: <span className="text-ink">{log.entity}</span></span>
                      <span>Hash: <span className="text-ink">{log.hash}</span></span>
                      <span>Prev: <span className="text-ink">{log.prevHash}</span></span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div className="px-6 py-10 text-center text-sm text-muted">No audit log entries match your search.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function JsonBlock({ title, data }) {
  return (
    <div className="border border-neutral-200 bg-white">
      <div className="px-4 py-2 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
        {title}
      </div>
      <pre className="px-4 py-3 text-xs font-mono text-ink overflow-x-auto whitespace-pre-wrap break-words">
        {data ? JSON.stringify(data, null, 2) : '— (no prior state)'}
      </pre>
    </div>
  )
}
