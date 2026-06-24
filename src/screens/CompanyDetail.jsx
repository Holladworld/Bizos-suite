import { useState } from 'react'
import { ArrowLeft, Building2, FileText, Wallet, Users, KeyRound, Ban, CheckCircle } from 'lucide-react'
import { governanceDocs, legalCompliance } from '../data/seed'
import { formatCurrency } from '../lib/format'

const SAMPLE_KPIS = [
  { id: 'income', label: 'Income', value: 4250000 },
  { id: 'expenses', label: 'Expenses', value: 2100000 },
  { id: 'profit', label: 'Profit', value: 2150000 },
]

const SAMPLE_STAFF = [
  { id: 's1', name: 'Tunde Adebayo', email: 'tunde@company.io', role: 'Staff Accountant' },
  { id: 's2', name: 'Chidi Okafor', email: 'chidi@company.io', role: 'Compliance Officer' },
]

const SAMPLE_TOKENS = [
  { id: 'INV-TOK-0091', recipient: 'investor@halan.vc', expires: '2026-02-10' },
  { id: 'INV-TOK-0088', recipient: 'partner@orbit.capital', expires: '2026-02-02' },
]

export default function CompanyDetail({ company, onBack }) {
  const [status, setStatus] = useState(company.status)
  const [docs] = useState(governanceDocs)

  const verified = docs.filter((d) => d.status === 'uploaded').length
  const missing = docs.filter((d) => d.status === 'missing').length

  const toggleSuspend = () => {
    setStatus((s) => (s === 'Suspended' ? 'Active' : 'Suspended'))
  }

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-neutral-500 hover:text-ink transition-colors">
        <ArrowLeft size={16} /> Back to Companies
      </button>

      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-brand-soft flex items-center justify-center">
            <Building2 size={22} className="text-brand" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink">{company.name}</h1>
            <p className="text-sm text-muted mt-1">
              {company.founder} · {company.country} · {company.tier}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold border ${
            status === 'Active' ? 'border-emerald-300 text-emerald-700 bg-emerald-50'
              : status === 'Suspended' ? 'border-rose-300 text-rose-700 bg-rose-50'
                : 'border-amber-300 text-amber-700 bg-amber-50'
          }`}>
            {status}
          </span>
          <button
            onClick={toggleSuspend}
            className={`btn-secondary text-xs flex items-center gap-1.5 ${status === 'Suspended' ? '' : 'hover:border-rose-300 hover:text-rose-600'}`}
          >
            {status === 'Suspended' ? <><CheckCircle size={13} /> Reactivate</> : <><Ban size={13} /> Suspend</>}
          </button>
        </div>
      </div>

      {/* Document checklist */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4 flex items-center gap-2">
          <FileText size={15} /> Document Checklist
        </h2>
        <p className="text-xs text-muted mb-4">{verified} verified · {missing} missing · {docs.length} total</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {docs.map((doc) => (
            <div key={doc.id} className="surface p-4 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm text-ink truncate">{doc.label}</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Tier {doc.tier}</p>
              </div>
              <span className={`inline-flex items-center shrink-0 px-2 py-0.5 text-[11px] font-semibold border ${
                doc.status === 'uploaded' ? 'border-emerald-300 text-emerald-700 bg-emerald-50'
                  : doc.status === 'missing' ? 'border-rose-300 text-rose-700 bg-rose-50'
                    : 'border-amber-300 text-amber-700 bg-amber-50'
              }`}>
                {doc.status === 'uploaded' ? 'Verified' : doc.status === 'missing' ? 'Missing' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Financial data (read-only) */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4 flex items-center gap-2">
          <Wallet size={15} /> Financial Summary (Read-Only)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {SAMPLE_KPIS.map((k) => (
            <div key={k.id} className="surface p-5">
              <p className="text-xs text-muted">{k.label}</p>
              <p className="text-2xl font-bold text-ink mt-1">{formatCurrency(k.value, company.currency)}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Staff list */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4 flex items-center gap-2">
            <Users size={15} /> Staff Members
          </h2>
          <div className="surface divide-y divide-neutral-200">
            {SAMPLE_STAFF.map((s) => (
              <div key={s.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="text-ink">{s.name}</p>
                  <p className="text-xs text-neutral-500">{s.email}</p>
                </div>
                <span className="text-xs text-neutral-600">{s.role}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Investor tokens */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4 flex items-center gap-2">
            <KeyRound size={15} /> Investor Tokens
          </h2>
          <div className="surface divide-y divide-neutral-200">
            {SAMPLE_TOKENS.map((t) => (
              <div key={t.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="text-ink">{t.recipient}</p>
                  <p className="font-mono text-xs text-neutral-500">{t.id}</p>
                </div>
                <span className="font-mono text-xs text-neutral-600">Exp: {t.expires}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Legal compliance summary */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4 flex items-center gap-2">
          <FileText size={15} /> Legal Compliance Summary
        </h2>
        <div className="surface divide-y divide-neutral-200">
          {legalCompliance.map((item) => (
            <div key={item.id} className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {item.status === 'ok' ? <CheckCircle size={16} className="text-emerald-600" /> : <Ban size={16} className="text-amber-600" />}
                <span className="text-sm text-ink font-medium">{item.label}</span>
              </div>
              <span className="font-mono text-xs text-neutral-600">{item.value || '—'}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
