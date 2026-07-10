import { useState, useEffect } from 'react'
import { Lock, Globe, Plus, ShieldAlert, X, Copy, Check, FileText, Upload, Download, Eye, Crown, ArrowLeft } from 'lucide-react'
import { activeTokens } from '../data/seed'
import { formatDate } from '../lib/format'
import { vaultApi } from '../lib/api'
import { useToast } from '../lib/ToastContext'

const MODES = [
  {
    id: 'stealth',
    title: 'Stealth Mode (Private Vault)',
    icon: Lock,
    desc: 'Your business stays entirely under the radar. Access is strictly limited to stakeholders you manually invite via secure, time-limited tokens.',
  },
  {
    id: 'public',
    title: 'Publicly Listed (Investor Directory)',
    icon: Globe,
    desc: 'Broadcast your verified startup to a curated network of global venture capitalists and angel investors.',
  },
]

const PORTAL_DOCS = [
  { id: 'cac', label: 'CAC Certificate', fileName: 'cac-cert-2024.pdf' },
  { id: 'tin', label: 'TIN Document', fileName: 'tin-letter.pdf' },
  { id: 'vat', label: 'VAT Certificate', fileName: 'vat-cert.pdf' },
  { id: 'bank', label: 'Bank Statement', fileName: 'bank-h2.pdf' },
]

export default function InvestorPortal({ compliance, profileComplete, isPremium, onUpgrade, companyId, onNavigate }) {
  const [mode, setMode] = useState('stealth')
  const [complianceAlert, setComplianceAlert] = useState(false)
  const [tokens, setTokens] = useState(activeTokens)
  const [copied, setCopied] = useState(null)
  const [docs, setDocs] = useState(PORTAL_DOCS)
  const { toast } = useToast()

  useEffect(() => {
    if (!companyId) return
    let mounted = true
    ;(async () => {
      const { data, error } = await vaultApi.listTokens(companyId)
      if (!mounted) return
      if (!error && data && data.length > 0) {
        setTokens(data.map((t) => ({
          id: t.token,
          recipient: t.investor_email,
          scope: 'view_summary',
          created: (t.created_at || '').split('T')[0],
          expires: (t.expires_at || '').split('T')[0],
          lastAccessed: '—',
        })))
      }
    })()
    return () => { mounted = false }
  }, [companyId])

  const allCompliant = compliance?.every((c) => c.status === 'ok') && tokens.length > 0

  const handleToggle = (next) => {
    if (next === 'public' && !allCompliant) {
      setMode('stealth')
      setComplianceAlert(true)
      return
    }
    setMode(next)
    setComplianceAlert(false)
  }

  const handleGenerate = async () => {
    if (!isPremium) {
      onUpgrade?.()
      return
    }
    if (!profileComplete) return
    if (companyId) {
      const { data, error } = await vaultApi.createToken(companyId, 'invitee@example.com', 'Investor')
      if (error) { toast('Failed to generate token: ' + error, 'error'); return }
      setTokens((prev) => [
        { id: data.token, recipient: 'invitee@example.com', scope: 'view_summary', created: new Date().toISOString().slice(0, 10), expires: (data.expires_at || '').split('T')[0], lastAccessed: '—' },
        ...prev,
      ])
      toast('Vault token generated.', 'success')
    } else {
      const id = `INV-TOK-${Math.floor(100 + Math.random() * 900)}`
      setTokens((prev) => [
        { id, recipient: 'invitee@example.com', scope: 'view_summary', created: new Date().toISOString().slice(0, 10), expires: '2026-02-22', lastAccessed: '—' },
        ...prev,
      ])
    }
  }

  const copyToken = (id) => {
    navigator.clipboard?.writeText(id).catch(() => {})
    setCopied(id)
    setTimeout(() => setCopied(null), 1500)
  }
  const revokeToken = async (id) => {
    setTokens((prev) => prev.filter((t) => t.id !== id))
    if (companyId) await vaultApi.revokeToken(id)
    toast('Token revoked.', 'info')
  }

  const handleDocAction = (docId, action) => {
    if (action === 'upload') {
      setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, uploaded: true } : d)))
    }
  }

  return (
    <div className="p-8 lg:p-10 space-y-10 animate-fade-in">
      <div>
        {onNavigate && (
          <button onClick={() => onNavigate('dashboard')} className="btn-ghost text-xs flex items-center gap-1.5 mb-4">
            <ArrowLeft size={14} /> Back to Dashboard
          </button>
        )}
        <h1 className="text-2xl font-bold text-ink">Investor Portal</h1>
        <p className="text-sm text-muted mt-1">Manage access tokens and capital-raise visibility.</p>
      </div>

      {!profileComplete && (
        <div className="surface p-4 flex items-center gap-3 border-l-2 border-l-amber-400">
          <ShieldAlert size={16} className="text-amber-600 shrink-0" />
          <p className="text-sm text-amber-800 flex-1">
            Complete your profile first to unlock investor access and token generation.
          </p>
        </div>
      )}

      <section className="surface p-7">
        <h2 className="text-base font-semibold text-ink">Capital Raise & Visibility Settings</h2>
        <p className="text-sm text-muted mt-1 mb-6">Choose how your verified business appears to the investor network.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MODES.map((m) => {
            const Icon = m.icon
            const active = mode === m.id
            return (
              <button
                key={m.id}
                onClick={() => handleToggle(m.id)}
                className={`relative text-left p-5 border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand ${
                  active ? 'border-brand bg-brand-soft' : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <Icon size={18} className={active ? 'text-brand' : 'text-neutral-400'} />
                    <span className={`text-sm font-semibold ${active ? 'text-brand' : 'text-ink'}`}>{m.title}</span>
                  </div>
                  <ToggleSwitch on={active} />
                </div>
                <p className="text-xs text-muted leading-relaxed">{m.desc}</p>
              </button>
            )
          })}
        </div>

        {complianceAlert && (
          <div className="mt-5 flex items-start gap-3 border border-rose-200 bg-rose-50 px-4 py-3 animate-fade-in">
            <ShieldAlert size={18} className="text-rose-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-rose-800 font-medium">Profile must be 100% compliant before listing publicly.</p>
              <p className="text-xs text-rose-700 mt-0.5">Please complete your documentation pipeline.</p>
            </div>
            <button onClick={() => setComplianceAlert(false)} className="text-rose-400 hover:text-rose-700"><X size={15} /></button>
          </div>
        )}
      </section>

      <section className="surface">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              Access Tokens
              {!isPremium && <Crown size={13} className="text-brand" />}
            </h3>
            <p className="text-xs text-muted mt-0.5">
              {tokens.length} active · last accessed {tokens[0]?.lastAccessed || '—'}
            </p>
          </div>
          <button onClick={handleGenerate} className="btn-primary text-xs flex items-center gap-1.5">
            {isPremium ? <><Plus size={14} /> Generate</> : <><Crown size={14} /> Upgrade to Generate</>}
          </button>
        </div>
        <div className="divide-y divide-neutral-200">
          {tokens.map((t) => (
            <div key={t.id} className="px-6 py-4 grid grid-cols-12 gap-4 items-center text-sm">
              <div className="col-span-5">
                <p className="text-ink">{t.recipient}</p>
                <p className="font-mono text-[11px] text-neutral-500 mt-0.5">{t.id}</p>
              </div>
              <div className="col-span-2 font-mono text-xs text-neutral-600">{t.scope}</div>
              <div className="col-span-2 font-mono text-xs text-neutral-600">
                <span className="block text-[10px] uppercase tracking-wide text-neutral-400">Created</span>
                {formatDate(t.created)}
              </div>
              <div className="col-span-2 font-mono text-xs text-neutral-600">
                <span className="block text-[10px] uppercase tracking-wide text-neutral-400">Expires</span>
                {formatDate(t.expires)}
              </div>
              <div className="col-span-1 flex justify-end gap-2">
                <button onClick={() => copyToken(t.id)} className="text-neutral-400 hover:text-brand transition-colors" aria-label="Copy token">
                  {copied === t.id ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                </button>
                <button onClick={() => revokeToken(t.id)} className="text-neutral-400 hover:text-rose-600 transition-colors" aria-label="Revoke token">
                  <X size={15} />
                </button>
              </div>
            </div>
          ))}
          {tokens.length === 0 && (
            <div className="px-6 py-10 text-center text-sm text-muted">No active tokens. Generate one to grant investor access.</div>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4">Investor Documents</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {docs.map((doc) => (
            <div key={doc.id} className="surface p-5 flex flex-col">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-9 h-9 border border-neutral-200 bg-neutral-50 flex items-center justify-center shrink-0">
                  <FileText size={15} className="text-neutral-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-ink leading-tight">{doc.label}</p>
                  {doc.uploaded ? (
                    <p className="font-mono text-[11px] text-emerald-600 mt-1">{doc.fileName}</p>
                  ) : (
                    <p className="text-[11px] text-neutral-400 mt-1">Not uploaded</p>
                  )}
                </div>
              </div>
              <div className="flex gap-1 mt-auto pt-4 border-t border-neutral-200">
                <button onClick={() => handleDocAction(doc.id, 'upload')} className="btn-ghost text-xs flex items-center gap-1 flex-1 justify-center">
                  <Upload size={12} /> Upload
                </button>
                <button disabled={!doc.uploaded} className="btn-ghost text-xs flex items-center gap-1 flex-1 justify-center disabled:opacity-30" title="View">
                  <Eye size={12} /> View
                </button>
                <button disabled={!doc.uploaded} className="btn-ghost text-xs flex items-center gap-1 flex-1 justify-center disabled:opacity-30" title="Download">
                  <Download size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function ToggleSwitch({ on }) {
  return (
    <span className={`relative inline-flex h-5 w-9 items-center transition-colors duration-200 ${on ? 'bg-brand' : 'bg-neutral-300'}`}>
      <span className={`inline-block h-4 w-4 bg-white transition-transform duration-200 ${on ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </span>
  )
}
