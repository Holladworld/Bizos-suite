import { useState, useMemo, useEffect } from 'react'
import {
  ChevronDown, CheckCircle2, AlertTriangle, Upload, FileText, X, ShieldAlert,
  Lock, Handshake, Download, Check, Clock, RefreshCw, FileEdit, Archive, XCircle,
  Building2, Wallet, Users, ShieldCheck, Scale, ArrowRight, ExternalLink, ArrowLeft,
} from 'lucide-react'
import { DOC_CATEGORIES, CATEGORY_ACCESS } from '../data/pricing'
import { governanceDocs as demoGovernanceDocs } from '../data/seed'
import { getLocalizedLabels } from '../lib/localization'
import AgentModal from '../components/AgentModal'
import { useToast } from '../lib/ToastContext'
import { documentsApi, agentRequestsApi } from '../lib/api'
import { supabase } from '../lib/supabase'
import { calculateScore, CATEGORY_LABELS } from '../lib/governanceScore'
import { getSignedUrlByPath } from '../lib/storage'

const STATUS_META = {
  uploaded: { label: 'Uploaded', cls: 'border-amber-300 text-amber-700 bg-amber-50', icon: Upload },
  pending: { label: 'Processing', cls: 'border-amber-300 text-amber-700 bg-amber-50', icon: AlertTriangle },
  missing: { label: 'Missing', cls: 'border-rose-300 text-rose-700 bg-rose-50', icon: AlertTriangle },
  draft: { label: 'Draft Pending Review', cls: 'border-blue-300 text-blue-700 bg-blue-50', icon: FileEdit },
  awaiting: { label: 'Awaiting Verification', cls: 'border-violet-300 text-violet-700 bg-violet-50', icon: Clock },
  verified: { label: 'Verified', cls: 'border-emerald-300 text-emerald-700 bg-emerald-50', icon: CheckCircle2 },
  rejected: { label: 'Closed - Rejected', cls: 'border-rose-300 text-rose-700 bg-rose-50', icon: XCircle },
  archived: { label: 'Closed - Archived', cls: 'border-neutral-300 text-neutral-600 bg-neutral-50', icon: Archive },
}

const CATEGORY_ICONS = { Building2, Wallet, Users, ShieldCheck, Scale }

function healthColor(score) {
  if (score >= 70) return { bar: 'bg-emerald-500', text: 'text-emerald-700', label: 'Venture-Grade' }
  if (score >= 41) return { bar: 'bg-amber-500', text: 'text-amber-700', label: 'Building' }
  return { bar: 'bg-rose-500', text: 'text-rose-700', label: 'Early Stage' }
}

export default function LegalScreen({ country, companyName, onAgentRequest, currentPlan = 'growth', onNavigateBilling, companyId, onNavigate }) {
  const [docs, setDocs] = useState([])
  const [openCats, setOpenCats] = useState({ 1: true, 2: true, 3: true, 4: true, 5: true })
  const [agentTarget, setAgentTarget] = useState(null)
  const [templateModal, setTemplateModal] = useState(null)
  const [signedUrls, setSignedUrls] = useState({})
  const { toast } = useToast()
  const regulatoryItems = getLocalizedLabels(country)

  useEffect(() => {
    if (!companyId) return
    let mounted = true
    ;(async () => {
      const { data, error } = await documentsApi.list(companyId)
      if (!mounted) return
      if (!error && data && data.length > 0) {
        setDocs(data.map((d) => ({
          id: d.id,
          label: d.label,
          tier: d.category,
          status: d.status,
          fileName: d.file_name,
          fileUrl: d.file_url,
          critical: d.critical,
          rejectReason: d.reject_reason,
        })))
        const urls = {}
        for (const doc of data) {
          if (doc.file_url) {
            try {
              const url = await getSignedUrlByPath(doc.file_url, 60)
              if (url) urls[doc.id] = url
            } catch {}
          }
        }
        if (mounted) setSignedUrls(urls)
      } else {
        setDocs(demoGovernanceDocs.map((d) => ({ ...d, status: 'missing', fileName: null })))
      }
    })()
    return () => { mounted = false }
  }, [companyId])

  const accessibleCats = CATEGORY_ACCESS[currentPlan] || [1, 2]

  const toggleCat = (id) => setOpenCats((p) => ({ ...p, [id]: !p[id] }))

  const handleUpload = async (docId) => {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'uploaded', fileName: `${d.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf` } : d)))
    if (companyId) {
      const doc = docs.find((d) => d.id === docId)
      if (doc) await documentsApi.updateStatus(docId, 'uploaded', { file_name: `${doc.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf` })
    }
    toast(`Document uploaded: ${docs.find((d) => d.id === docId)?.label}`, 'success')
  }

  const handleApproveDraft = async (docId) => {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'awaiting' } : d)))
    if (companyId) await documentsApi.updateStatus(docId, 'awaiting')
    toast('Draft approved and pushed to vault for platform verification.', 'success')
  }

  const handleReupload = async (docId) => {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'pending', rejectReason: null } : d)))
    if (companyId) await documentsApi.updateStatus(docId, 'pending', { reject_reason: null })
    toast('Document re-uploaded for review.', 'info')
  }

  const handleRemove = (docId) => {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'missing', fileName: null } : d)))
  }

  const handleAgentRequest = async (payload) => {
    onAgentRequest?.(payload)
    if (companyId) {
      const { data: { user } } = await supabase.auth.getUser()
      await agentRequestsApi.create({ company_id: companyId, document_name: payload.docName, status: 'Open' })
      // Notify platform admins
      const { data: admins } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('role', 'admin')
      if (admins && admins.length > 0) {
        await Promise.all(
          admins.map(async (admin) => {
            await supabase.rpc('create_notification_with_email', {
              p_user_id: admin.id,
              p_type: 'agent_request',
              p_title: `New agent request: ${payload.docName}`,
              p_message: payload.message || `Agent inquiry for ${payload.docName} from ${payload.email || 'a founder'}`,
              p_data: { company_id: companyId, document_name: payload.docName, founder_email: payload.email },
            })
            if (admin.email) {
              try {
                await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification-email`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    to: admin.email,
                    type: 'agent_request',
                    title: `New agent request: ${payload.docName}`,
                    message: payload.message || `Agent inquiry for ${payload.docName} from ${payload.email || 'a founder'}`,
                  }),
                })
              } catch { /* best-effort */ }
            }
          })
        )
      }
    }
    toast(`Agent request submitted for: ${payload.docName}`, 'success')
  }

  // Governance Health Score — computed from actual documents
  const { healthScore, categoryBreakdown } = useMemo(() => {
    if (docs.length === 0) {
      return {
        healthScore: 0,
        categoryBreakdown: DOC_CATEGORIES.map((c) => ({
          key: c.id,
          label: CATEGORY_LABELS[Object.keys(CATEGORY_LABELS)[c.id - 1]] || c.name,
          value: 0,
        })),
      }
    }
    const score = calculateScore(docs.map((d) => ({ category: d.tier, status: d.status })))
    const breakdown = DOC_CATEGORIES.map((cat) => {
      const catDocs = docs.filter((d) => d.tier === cat.id)
      const good = catDocs.filter((d) => ['uploaded', 'awaiting', 'verified'].includes(d.status)).length
      const pct = catDocs.length > 0 ? Math.round((good / catDocs.length) * 100) : 0
      const labelKey = Object.keys(CATEGORY_LABELS)[cat.id - 1]
      return { key: cat.id, label: CATEGORY_LABELS[labelKey] || cat.name, value: pct }
    })
    return { healthScore: score, categoryBreakdown: breakdown }
  }, [docs])

  const hc = healthColor(healthScore)

  const ipMissing = docs.find((d) => d.id === 'ip-assign')?.status === 'missing'
  const founderMissing = docs.find((d) => d.id === 'founder-agmt')?.status === 'missing'
  const showCritical = ipMissing || founderMissing
  const missingCount = docs.filter((d) => d.status === 'missing').length
  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-8 sm:space-y-10 animate-fade-in">
      <div>
        {onNavigate && (
          <button onClick={() => onNavigate('dashboard')} className="btn-ghost text-xs flex items-center gap-1.5 mb-4">
            <ArrowLeft size={14} /> Back to Dashboard
          </button>
        )}
        <h1 className="text-2xl font-bold text-ink">Legal & Compliance</h1>
        <p className="text-sm text-muted mt-1">
          Functional governance architecture · Regulatory identifiers ({country || 'Nigeria'})
        </p>
      </div>

      {/* Governance Health Score */}
      <section className="surface p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-ink">Governance Health Score</h3>
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold font-mono ${hc.text}`}>{healthScore}%</span>
            <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${hc.text} border-current bg-transparent`}>
              {hc.label}
            </span>
          </div>
        </div>
        <div className="w-full h-2.5 bg-neutral-100 mb-5">
          <div className={`h-full transition-all duration-500 ${hc.bar}`} style={{ width: `${healthScore}%` }} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {categoryBreakdown.map((c) => {
            const cc = healthColor(c.value)
            return (
              <div key={c.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{c.label}</span>
                  <span className={`text-xs font-mono font-semibold ${cc.text}`}>{c.value}%</span>
                </div>
                <div className="w-full h-1.5 bg-neutral-100">
                  <div className={`h-full ${cc.bar}`} style={{ width: `${c.value}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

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
                  <div className="w-4 h-4 rounded-full border-1.5 border-amber-400 bg-amber-50 shrink-0" />
                )}
                <span className="text-sm text-ink font-medium">{item.label}</span>
              </div>
              <span className={`font-mono text-xs ${item.status === 'ok' ? 'text-emerald-700' : 'text-amber-600'}`}>
                {item.value || (item.status === 'ok' ? 'Verified' : 'Unverified')}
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

      {/* Functional Categories (de-tiered) */}
      {DOC_CATEGORIES.map((cat) => {
        const catDocs = docs.filter((d) => d.tier === cat.id)
        const isOpen = openCats[cat.id]
        const isLocked = !accessibleCats.includes(cat.id)
        const CatIcon = CATEGORY_ICONS[cat.icon] || FileText
        return (
          <section key={cat.id}>
            <button
              onClick={() => toggleCat(cat.id)}
              className="w-full flex items-center justify-between pb-3 border-b border-neutral-200"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-8 h-8 border border-neutral-200 bg-neutral-50 flex items-center justify-center">
                  <CatIcon size={15} className="text-neutral-500" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                    {cat.name}
                    {isLocked && <Lock size={12} className="text-neutral-400" />}
                  </h2>
                  <p className="text-xs text-muted mt-0.5">{catDocs.length} documents</p>
                </div>
              </div>
              <ChevronDown size={18} className={`text-neutral-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
              <div className="relative mt-5 animate-fade-in">
                {isLocked && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center">
                    <div className="bg-surface border border-brand px-6 py-5 max-w-md text-center">
                      <Lock size={20} className="text-brand mx-auto mb-3" />
                      <p className="text-sm font-semibold text-ink">Premium Governance Upgrade Required</p>
                      <p className="text-xs text-muted mt-1.5 mb-4">
                        Upgrade to the Growth or Enterprise Plan to unlock operational risk vectors and templates.
                      </p>
                      <button
                        onClick={() => onNavigateBilling?.()}
                        className="btn-primary text-xs flex items-center gap-1.5 mx-auto"
                      >
                        Upgrade Workspace Plan <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                )}
                <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${isLocked ? 'blur-sm pointer-events-none' : ''}`}>
                  {catDocs.map((doc) => {
                    const meta = STATUS_META[doc.status] || STATUS_META.missing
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
                                {doc.critical && <span className="text-[9px] font-bold uppercase tracking-wide text-rose-600">Critical</span>}
                              </p>
                              {doc.fileName ? (
                                <div>
                                  <p className="font-mono text-[11px] text-neutral-500 mt-1 break-all">{doc.fileName}</p>
                                  {signedUrls[doc.id] && (
                                    <a href={signedUrls[doc.id]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-brand hover:text-brand-dark mt-1">
                                      <ExternalLink size={10} /> View file
                                    </a>
                                  )}
                                </div>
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
                          {doc.status === 'missing' && (
                            <>
                              <button onClick={() => handleUpload(doc.id)} className="btn-ghost text-xs flex items-center gap-1.5 flex-1 justify-center">
                                <Upload size={13} /> Upload
                              </button>
                              <button
                                onClick={() => setAgentTarget({ docName: doc.label, companyName: companyName || 'Your Company' })}
                                className="btn-primary text-xs flex items-center gap-1.5 shrink-0"
                              >
                                <Handshake size={13} /> Contact Agent
                              </button>
                              <button
                                onClick={() => setTemplateModal(doc)}
                                className="w-full text-[11px] text-brand hover:text-brand-dark text-left mt-1"
                              >
                                Access Bizos Template
                              </button>
                            </>
                          )}
                          {doc.status === 'uploaded' && (
                            <>
                              <button onClick={() => handleUpload(doc.id)} className="btn-ghost text-xs flex items-center gap-1.5 flex-1 justify-center">
                                <Upload size={13} /> Re-upload
                              </button>
                              <button onClick={() => handleRemove(doc.id)} className="text-neutral-400 hover:text-rose-600 px-2 transition-colors" aria-label={`Remove ${doc.label}`}>
                                <X size={14} />
                              </button>
                            </>
                          )}
                          {doc.status === 'pending' && (
                            <span className="text-xs text-muted flex items-center gap-1.5 py-1">
                              <Clock size={13} className="text-amber-500" /> Processing upload...
                            </span>
                          )}
                          {doc.status === 'draft' && (
                            <>
                              <button onClick={() => handleUpload(doc.id)} className="btn-secondary text-xs flex items-center gap-1.5 flex-1 justify-center">
                                <Download size={13} /> Review Draft
                              </button>
                              <button onClick={() => handleApproveDraft(doc.id)} className="btn-primary text-xs flex items-center gap-1.5 flex-1 justify-center">
                                <Check size={13} /> Approve &amp; Push to Vault
                              </button>
                            </>
                          )}
                          {doc.status === 'awaiting' && (
                            <div className="w-full">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-violet-300 bg-violet-50 text-violet-700">
                                <Clock size={11} /> Awaiting Platform Verification
                              </span>
                              <p className="text-[11px] text-muted mt-1.5">Expected completion: 2-3 business days</p>
                            </div>
                          )}
                          {doc.status === 'verified' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-emerald-300 bg-emerald-50 text-emerald-700">
                              <CheckCircle2 size={11} /> Verified — visible to investors
                            </span>
                          )}
                          {doc.status === 'rejected' && (
                            <div className="w-full space-y-2">
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-rose-300 bg-rose-50 text-rose-700">
                                <XCircle size={11} /> Closed - Rejected
                              </div>
                              {doc.rejectReason && <p className="text-[11px] text-rose-600">Reason: {doc.rejectReason}</p>}
                              <button onClick={() => handleReupload(doc.id)} className="btn-ghost text-xs flex items-center gap-1.5">
                                <RefreshCw size={13} /> Re-upload
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>
        )
      })}

      {/* Template Lock Modal */}
      {templateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setTemplateModal(null)} aria-hidden />
          <div className="relative bg-surface border border-neutral-200 w-full max-w-sm animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <h2 className="text-sm font-semibold text-ink">Bizos Template Library</h2>
              <button onClick={() => setTemplateModal(null)} className="text-neutral-400 hover:text-ink"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="w-10 h-10 bg-brand-soft flex items-center justify-center">
                <FileText size={18} className="text-brand" />
              </div>
              <p className="text-sm font-semibold text-ink">Unlock Institutional Blueprints</p>
              <p className="text-xs text-muted leading-relaxed">
                Upgrade your workspace plan to access our verified library of premium enterprise templates, legal frameworks, and compliance matrices.
              </p>
              <button
                onClick={() => { setTemplateModal(null); onNavigateBilling?.() }}
                className="btn-primary text-xs w-full justify-center flex items-center gap-1.5"
              >
                Go to Billing <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </div>
      )}

      <AgentModal
        open={!!agentTarget}
        onClose={() => setAgentTarget(null)}
        docName={agentTarget?.docName}
        companyName={agentTarget?.companyName}
        onSubmit={handleAgentRequest}
      />
    </div>
  )
}
