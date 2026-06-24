import { useState } from 'react'
import { ChevronDown, CheckCircle2, AlertTriangle, Upload, FileText, X, ShieldAlert, Lock, Handshake, Download, Check, Clock, RefreshCw } from 'lucide-react'
import { governanceDocs } from '../data/seed'
import { getLocalizedLabels } from '../lib/localization'
import AgentModal from '../components/AgentModal'

const STATUS_META = {
  uploaded: { label: 'Verified', cls: 'border-emerald-300 text-emerald-700 bg-emerald-50', icon: CheckCircle2 },
  pending: { label: 'Processing', cls: 'border-amber-300 text-amber-700 bg-amber-50', icon: AlertTriangle },
  missing: { label: 'Missing', cls: 'border-rose-300 text-rose-700 bg-rose-50', icon: AlertTriangle },
  draft: { label: 'Draft Pending Review', cls: 'border-blue-300 text-blue-700 bg-blue-50', icon: Clock },
  awaiting: { label: 'Awaiting Verification', cls: 'border-violet-300 text-violet-700 bg-violet-50', icon: Clock },
  verified: { label: 'Verified', cls: 'border-emerald-300 text-emerald-700 bg-emerald-50', icon: CheckCircle2 },
  rejected: { label: 'Closed - Rejected', cls: 'border-rose-300 text-rose-700 bg-rose-50', icon: AlertTriangle },
}

const TIERS = [
  { id: 1, name: 'Foundation', subtitle: 'Seed / Pre-Seed Ready' },
  { id: 2, name: 'Operational Protection', subtitle: 'Growth Ready' },
  { id: 3, name: 'Institutional Governance', subtitle: 'Series A+ Ready' },
]

export default function LegalScreen({ country, companyName, onAgentRequest }) {
  const [docs, setDocs] = useState(governanceDocs)
  const [openTiers, setOpenTiers] = useState({ 1: true, 2: true, 3: true })
  const [agentTarget, setAgentTarget] = useState(null)
  const regulatoryItems = getLocalizedLabels(country)

  const toggleTier = (id) => setOpenTiers((p) => ({ ...p, [id]: !p[id] }))

  const handleUpload = (docId) => {
    setDocs((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, status: 'uploaded', fileName: `${d.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf` }
          : d,
      ),
    )
  }

  const handleApproveDraft = (docId) => {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'awaiting' } : d)))
  }

  const handleReupload = (docId) => {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'pending', rejectReason: null } : d)))
  }

  const handleRemove = (docId) => {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'missing', fileName: null } : d)))
  }

  const ipMissing = docs.find((d) => d.id === 'ip-assign')?.status === 'missing'
  const founderMissing = docs.find((d) => d.id === 'founder-agmt')?.status === 'missing'
  const showCritical = ipMissing || founderMissing
  const missingCount = docs.filter((d) => d.status === 'missing').length

  return (
    <div className="p-8 lg:p-10 space-y-10 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Legal & Compliance</h1>
        <p className="text-sm text-muted mt-1">
          Three-tier governance architecture · Regulatory identifiers ({country || 'Nigeria'})
        </p>
      </div>

      {/* Regulatory identifiers */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4">
          Regulatory Identifiers
        </h2>
        <div className="surface divide-y divide-neutral-200">
          {regulatoryItems.map((item) => (
            <div key={item.id} className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {item.status === 'ok' ? (
                  <CheckCircle2 size={16} className="text-emerald-600" />
                ) : (
                  <AlertTriangle size={16} className="text-amber-600" />
                )}
                <span className="text-sm text-ink font-medium">{item.label}</span>
              </div>
              <span className={`font-mono text-xs ${item.status === 'warn' || item.status === 'pending' ? 'text-amber-700' : 'text-neutral-600'}`}>
                {item.value || '—'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Critical risk alert */}
      {showCritical && (
        <div className="border border-rose-300 bg-rose-50 px-6 py-4 flex items-start gap-3 animate-fade-in">
          <ShieldAlert size={20} className="text-rose-600 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-rose-800">
              CRITICAL LEGAL VULNERABILITY: Unassigned Intellectual Property detected.
            </p>
            <p className="text-xs text-rose-700 mt-1">
              Upload IP Assignment Agreement to resolve. Missing founder or IP assignment documents
              create direct ownership risk during investor due diligence.
            </p>
          </div>
        </div>
      )}

      {missingCount > 0 && (
        <div className="border border-amber-200 bg-amber-50 px-5 py-3 flex items-center gap-2">
          <AlertTriangle size={15} className="text-amber-600 shrink-0" />
          <p className="text-xs text-amber-800">
            Missing documents may block investor due diligence. {missingCount} document(s) require attention.
          </p>
        </div>
      )}

      {/* Three tiers */}
      {TIERS.map((tier) => {
        const tierDocs = docs.filter((d) => d.tier === tier.id)
        const isOpen = openTiers[tier.id]
        return (
          <section key={tier.id}>
            <button
              onClick={() => toggleTier(tier.id)}
              className="w-full flex items-center justify-between pb-3 border-b border-neutral-200"
            >
              <div className="text-left">
                <h2 className="text-sm font-semibold text-ink">
                  Tier {tier.id}: {tier.name}
                </h2>
                <p className="text-xs text-muted mt-0.5">{tier.subtitle}</p>
              </div>
              <ChevronDown
                size={18}
                className={`text-neutral-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5 animate-fade-in">
                {tierDocs.map((doc) => {
                  const meta = STATUS_META[doc.status]
                  const Icon = meta.icon
                  return (
                    <div
                      key={doc.id}
                      className={`surface p-5 flex flex-col ${doc.critical && doc.status === 'missing' ? 'border-rose-300' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 border border-neutral-200 bg-neutral-50 flex items-center justify-center shrink-0">
                            <FileText size={15} className="text-neutral-400" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-ink leading-tight flex items-center gap-1.5">
                              {doc.label}
                              {doc.critical && (
                                <span className="text-[9px] font-bold uppercase tracking-wide text-rose-600">
                                  Critical
                                </span>
                              )}
                            </p>
                            {doc.fileName ? (
                              <p className="font-mono text-[11px] text-neutral-500 mt-1 break-all">{doc.fileName}</p>
                            ) : (
                              <p className="text-[11px] text-neutral-400 mt-1">No file uploaded</p>
                            )}
                          </div>
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border ${meta.cls}`}>
                          <Icon size={11} /> {meta.label}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-4 pt-4 border-t border-neutral-200 flex-wrap">
                        {/* Missing: Upload + Contact Agent */}
                        {doc.status === 'missing' && (
                          <>
                            <button
                              onClick={() => handleUpload(doc.id)}
                              className="btn-ghost text-xs flex items-center gap-1.5 flex-1 justify-center"
                            >
                              <Upload size={13} /> Upload
                            </button>
                            <button
                              onClick={() => setAgentTarget({ docName: doc.label, companyName: companyName || 'Your Company' })}
                              className="btn-primary text-xs flex items-center gap-1.5 shrink-0"
                            >
                              <Handshake size={13} /> Contact Agent
                            </button>
                            {doc.critical && <Lock size={13} className="text-rose-400 self-center" />}
                          </>
                        )}

                        {/* Uploaded: Re-upload + Remove */}
                        {doc.status === 'uploaded' && (
                          <>
                            <button
                              onClick={() => handleUpload(doc.id)}
                              className="btn-ghost text-xs flex items-center gap-1.5 flex-1 justify-center"
                            >
                              <Upload size={13} /> Re-upload
                            </button>
                            <button
                              onClick={() => handleRemove(doc.id)}
                              className="text-neutral-400 hover:text-rose-600 px-2 transition-colors"
                              aria-label={`Remove ${doc.label}`}
                            >
                              <X size={14} />
                            </button>
                          </>
                        )}

                        {/* Pending: Processing */}
                        {doc.status === 'pending' && (
                          <span className="text-xs text-muted flex items-center gap-1.5 py-1">
                            <Clock size={13} className="text-amber-500" /> Processing upload...
                          </span>
                        )}

                        {/* Draft Pending Client Review: Download/Review + Approve & Push to Vault */}
                        {doc.status === 'draft' && (
                          <>
                            <button
                              onClick={() => handleUpload(doc.id)}
                              className="btn-secondary text-xs flex items-center gap-1.5 flex-1 justify-center"
                            >
                              <Download size={13} /> Review Draft
                            </button>
                            <button
                              onClick={() => handleApproveDraft(doc.id)}
                              className="btn-primary text-xs flex items-center gap-1.5 flex-1 justify-center"
                            >
                              <Check size={13} /> Approve &amp; Push to Vault
                            </button>
                          </>
                        )}

                        {/* Awaiting Platform Verification: badge + expected date */}
                        {doc.status === 'awaiting' && (
                          <div className="w-full">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-violet-300 bg-violet-50 text-violet-700">
                              <Clock size={11} /> Awaiting Platform Verification
                            </span>
                            <p className="text-[11px] text-muted mt-1.5">Expected completion: 2-3 business days</p>
                          </div>
                        )}

                        {/* Verified: green badge */}
                        {doc.status === 'verified' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-emerald-300 bg-emerald-50 text-emerald-700">
                            <CheckCircle2 size={11} /> Verified — visible to investors
                          </span>
                        )}

                        {/* Closed - Rejected: red badge + reason + re-upload */}
                        {doc.status === 'rejected' && (
                          <div className="w-full space-y-2">
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-rose-300 bg-rose-50 text-rose-700">
                              <AlertTriangle size={11} /> Closed - Rejected
                            </div>
                            {doc.rejectReason && <p className="text-[11px] text-rose-600">Reason: {doc.rejectReason}</p>}
                            <button
                              onClick={() => handleReupload(doc.id)}
                              className="btn-ghost text-xs flex items-center gap-1.5"
                            >
                              <RefreshCw size={13} /> Re-upload
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
      <AgentModal
        open={!!agentTarget}
        onClose={() => setAgentTarget(null)}
        docName={agentTarget?.docName}
        companyName={agentTarget?.companyName}
        onSubmit={(payload) => onAgentRequest?.(payload)}
      />
    </div>
  )
}
