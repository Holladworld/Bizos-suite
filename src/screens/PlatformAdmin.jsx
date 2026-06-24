import { useState, useEffect } from 'react'
import { Building2, DollarSign, Handshake, FileCheck, Check, X, RefreshCw, Eye, ShieldCheck, ShieldX, Clock, Download, Archive, UserCheck, ChevronRight } from 'lucide-react'
import CompanyDetail from './CompanyDetail'
import { SkeletonTable } from '../components/Skeleton'
import { companiesApi, documentsApi, agentRequestsApi, accessRequestsApi } from '../lib/api'
import {
  platformKpis,
  platformCompanies,
  platformDocQueue,
  agentRequests,
  countryDistribution,
  platformRevenueSeries,
  platformInvestors,
  agentPartners,
  agentRequestTimeline,
  platformDocQueueExpanded,
  DOC_STATUS_FILTERS,
} from '../data/seed'
import { formatCurrency, formatDate } from '../lib/format'

const TIMEFRAMES = ['Monthly', 'Quarterly', 'Yearly']

const statusBadge = (status, type = 'company') => {
  const palettes = {
    company: { Active: 'border-emerald-300 text-emerald-700 bg-emerald-50', Pending: 'border-amber-300 text-amber-700 bg-amber-50', Suspended: 'border-rose-300 text-rose-700 bg-rose-50' },
    doc: { Verified: 'border-emerald-300 text-emerald-700 bg-emerald-50', Pending: 'border-amber-300 text-amber-700 bg-amber-50', Rejected: 'border-rose-300 text-rose-700 bg-rose-50' },
    agent: { Open: 'border-amber-300 text-amber-700 bg-amber-50', Assigned: 'border-blue-300 text-blue-700 bg-blue-50', Completed: 'border-emerald-300 text-emerald-700 bg-emerald-50' },
    investor: { Verified: 'border-emerald-300 text-emerald-700 bg-emerald-50', 'Pending Verification': 'border-amber-300 text-amber-700 bg-amber-50', Suspended: 'border-rose-300 text-rose-700 bg-rose-50', Active: 'border-emerald-300 text-emerald-700 bg-emerald-50' },
  }
  const palette = palettes[type] || palettes.company
  const cls = palette[status] || 'border-neutral-300 text-neutral-600 bg-neutral-50'
  return <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${cls}`}>{status}</span>
}

export default function PlatformAdmin({ activeTab }) {
  const tab = activeTab || 'overview'
  const [selectedCompany, setSelectedCompany] = useState(null)

  if (selectedCompany) {
    return <CompanyDetail company={selectedCompany} onBack={() => setSelectedCompany(null)} />
  }

  if (tab === 'companies') return <CompaniesView onSelect={setSelectedCompany} />
  if (tab === 'doc-queue') return <GlobalDocQueue />
  if (tab === 'agent-requests') return <AgentTracker />
  if (tab === 'revenue') return <RevenueView />
  if (tab === 'investors') return <InvestorDirectory />
  if (tab === 'agents') return <AgentPartners />
  if (tab === 'platform-settings') return <PlatformSettings />

  return <OverviewView onSelect={setSelectedCompany} />
}

/* ------------------------------ Overview ------------------------------ */

function OverviewView({ onSelect }) {
  const { totalStartups, totalRevenue, activeAgentRequests, docsAwaitingVerification } = platformKpis
  const kpis = [
    { id: 'startups', label: 'Total Companies', value: totalStartups, delta: 8, icon: Building2 },
    { id: 'revenue', label: 'Platform Revenue', value: formatCurrency(totalRevenue, 'USD'), delta: 14, icon: DollarSign },
    { id: 'agents', label: 'Active Agent Requests', value: activeAgentRequests, delta: 3, icon: Handshake },
    { id: 'docs', label: 'Pending Doc Verifications', value: docsAwaitingVerification, delta: -2, icon: FileCheck },
  ]

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Platform Overview</h1>
        <p className="text-sm text-muted mt-1">Master control panel for the Bizos multi-tenant platform.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((k) => (
          <div key={k.id} className="surface p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 bg-brand-soft flex items-center justify-center">
                <k.icon size={16} className="text-brand" />
              </div>
              <span className={`text-xs font-semibold ${k.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {k.delta >= 0 ? '+' : ''}{k.delta}%
              </span>
            </div>
            <p className="text-2xl font-bold text-ink">{k.value}</p>
            <p className="text-xs text-muted mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      <RevenueChart />
      <CountryTable />

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4">Recent Companies</h2>
        <div className="surface divide-y divide-neutral-200">
          {platformCompanies.slice(0, 5).map((c) => (
            <button key={c.id} onClick={() => onSelect(c)} className="w-full grid grid-cols-12 px-6 py-3 text-sm items-center text-left hover:bg-neutral-50 transition-colors">
              <div className="col-span-4 text-ink">{c.name}</div>
              <div className="col-span-2 text-neutral-600">{c.founder}</div>
              <div className="col-span-2 text-neutral-600">{c.country}</div>
              <div className="col-span-2 text-xs text-neutral-600">{c.docsVerified}/24 docs</div>
              <div className="col-span-2 flex justify-end">{statusBadge(c.status)}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------ Revenue View ------------------------------ */

function RevenueView() {
  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Platform Revenue</h1>
        <p className="text-sm text-muted mt-1">Total revenue from subscriptions and agent fees.</p>
      </div>
      <RevenueChart />
      <CountryTable />
    </div>
  )
}

function RevenueChart() {
  const [timeframe, setTimeframe] = useState('Monthly')
  const series = platformRevenueSeries[timeframe] || []
  const max = Math.max(...series, 1)
  const subRev = Math.round(series.reduce((a, b) => a + b, 0) * 0.78)
  const agentRev = Math.round(series.reduce((a, b) => a + b, 0) * 0.22)
  const labels = timeframe === 'Monthly'
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : timeframe === 'Quarterly'
      ? ['Q1', 'Q2', 'Q3', 'Q4']
      : ['Year']

  return (
    <div className="surface p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-semibold text-ink">Revenue Trend</h3>
        <div className="flex border border-neutral-200">
          {TIMEFRAMES.map((tf) => (
            <button key={tf} onClick={() => setTimeframe(tf)} className={`px-3 py-1 text-xs font-semibold transition-colors ${timeframe === tf ? 'bg-brand text-white' : 'text-neutral-500 hover:text-ink'}`}>
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-end gap-3 h-48 mb-6">
        {series.map((val, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-2">
            <span className="text-[10px] font-mono text-neutral-500">{val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}</span>
            <div className="w-full bg-brand transition-all duration-300" style={{ height: `${(val / max) * 100}%` }} />
            <span className="text-[10px] text-muted">{labels[i] || ''}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-neutral-200">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 bg-brand" />
          <div>
            <p className="text-xs text-muted">Subscription Revenue</p>
            <p className="text-sm font-semibold text-ink font-mono">{formatCurrency(subRev, 'USD')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 bg-emerald-500" />
          <div>
            <p className="text-xs text-muted">Agent Fees</p>
            <p className="text-sm font-semibold text-ink font-mono">{formatCurrency(agentRev, 'USD')}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* --------------------------- Country Distribution --------------------------- */

function CountryTable() {
  return (
    <div className="surface">
      <div className="px-6 py-4 border-b border-neutral-200">
        <h3 className="text-sm font-semibold text-ink">Country Distribution</h3>
      </div>
      <div className="divide-y divide-neutral-200">
        <div className="grid grid-cols-12 px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
          <div className="col-span-4">Country</div>
          <div className="col-span-3 text-right">Companies</div>
          <div className="col-span-3 text-right">Revenue (USD)</div>
          <div className="col-span-2 text-right">Avg Tier</div>
        </div>
        {countryDistribution.map((c) => (
          <div key={c.country} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
            <div className="col-span-4 text-ink">{c.country}</div>
            <div className="col-span-3 text-right font-mono text-neutral-600">{c.companies}</div>
            <div className="col-span-3 text-right font-mono text-neutral-600">{formatCurrency(c.revenue, 'USD')}</div>
            <div className="col-span-2 text-right text-xs text-neutral-600">{c.avgTier}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------ Companies ------------------------------ */

function CompaniesView({ onSelect }) {
  const [companies, setCompanies] = useState(platformCompanies)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data, error } = await companiesApi.list()
      if (!mounted) return
      if (!error && data && data.length > 0) setCompanies(data)
      setLoading(false)
    })()
    return () => { mounted = false }
  }, [])

  if (loading) return <div className="p-8 lg:p-10"><SkeletonTable rows={6} cols={5} /></div>

  const toggleStatus = (id) => {
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c
        if (c.status === 'Active') return { ...c, status: 'Suspended' }
        if (c.status === 'Suspended') return { ...c, status: 'Active' }
        return c
      }),
    )
  }

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Companies</h1>
        <p className="text-sm text-muted mt-1">All registered startups on the Bizos platform.</p>
      </div>
      <div className="surface">
        <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
          <div className="col-span-3">Company</div>
          <div className="col-span-2">Founder</div>
          <div className="col-span-2">Country</div>
          <div className="col-span-2 text-center">Documents</div>
          <div className="col-span-1 text-center">Tier</div>
          <div className="col-span-1 text-center">Status</div>
          <div className="col-span-1 text-right">Action</div>
        </div>
        <div className="divide-y divide-neutral-200">
          {companies.map((c) => (
            <div key={c.id} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
              <button onClick={() => onSelect(c)} className="col-span-3 text-left text-ink hover:text-brand transition-colors">
                {c.name}
              </button>
              <div className="col-span-2 text-neutral-600">{c.founder}</div>
              <div className="col-span-2 text-neutral-600">{c.country}</div>
              <div className="col-span-2 text-center font-mono text-xs text-neutral-600">{c.docsVerified}/24</div>
              <div className="col-span-1 text-center text-xs text-neutral-600">{c.tier}</div>
              <div className="col-span-1 text-center">{statusBadge(c.status)}</div>
              <div className="col-span-1 text-right">
                {c.status !== 'Pending' && (
                  <button onClick={() => toggleStatus(c.id)} className="text-[11px] text-neutral-400 hover:text-ink">
                    {c.status === 'Active' ? 'Suspend' : 'Reactivate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* --------------------------- Global Doc Queue --------------------------- */

function GlobalDocQueue() {
  const [queue, setQueue] = useState(platformDocQueueExpanded)
  const [filter, setFilter] = useState('All')
  const [assignTarget, setAssignTarget] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [dataLoaded, setDataLoaded] = useState(false)

  useEffect(() => {
    let mounted = true
    if (!dataLoaded) {
      ;(async () => {
        const { data, error } = await documentsApi.queue()
        if (!mounted) return
        if (!error && data && data.length > 0) {
          setQueue(data.map((d) => ({
            id: d.id,
            company: d.companies?.name || 'Unknown',
            docName: d.file_name || d.label,
            uploadedBy: d.uploaded_by || 'Founder',
            date: (d.created_at || '').split('T')[0],
            status: d.status,
          })))
        }
        setDataLoaded(true)
      })()
    }
    return () => { mounted = false }
  }, [dataLoaded])

  useEffect(() => {
    if (!dataLoaded) return
    setLoading(true)
    const t = setTimeout(() => setLoading(false), 1000)
    return () => clearTimeout(t)
  }, [filter, dataLoaded])

  const setStatus = async (id, status, extra = {}) => {
    setQueue((prev) => prev.map((d) => (d.id === id ? { ...d, status, ...extra } : d)))
    if (status === 'Verified') await documentsApi.verify(id)
    else if (status === 'Closed - Rejected') await documentsApi.reject(id, extra.rejectReason || '')
    else await documentsApi.updateStatus(id, status, extra)
  }

  const filtered = filter === 'All' ? queue : queue.filter((d) => d.status === filter || (filter === 'Closed' && d.status.startsWith('Closed')))

  const docStatusBadge = (s) => {
    const map = {
      Pending: 'border-amber-300 text-amber-700 bg-amber-50',
      'Draft Pending Client Review': 'border-blue-300 text-blue-700 bg-blue-50',
      'Awaiting Platform Verification': 'border-violet-300 text-violet-700 bg-violet-50',
      Verified: 'border-emerald-300 text-emerald-700 bg-emerald-50',
      Closed: 'border-neutral-300 text-neutral-600 bg-neutral-50',
      'Closed - Rejected': 'border-rose-300 text-rose-700 bg-rose-50',
    }
    return <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${map[s] || 'border-neutral-300 text-neutral-600 bg-neutral-50'}`}>{s}</span>
  }

  const handleAssign = () => {
    setStatus(assignTarget, 'Draft Pending Client Review')
    setAssignTarget(null)
  }

  const handleReject = () => {
    setStatus(rejectTarget, 'Closed - Rejected', { rejectReason: rejectReason.trim() || 'Does not meet compliance requirements.' })
    setRejectTarget(null)
    setRejectReason('')
  }

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Document Verification Queue</h1>
        <p className="text-sm text-muted mt-1">Central review for all documents uploaded by all companies.</p>
      </div>

      {/* Status filter tabs */}
      <div className="flex flex-wrap gap-2">
        {DOC_STATUS_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
              filter === f ? 'border-brand bg-brand-soft text-brand' : 'border-neutral-200 text-neutral-500 hover:text-ink'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : (
      <div className="surface">
        <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
          <div className="col-span-3">Company</div>
          <div className="col-span-3">Document</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1">Uploaded By</div>
          <div className="col-span-1">Date</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>
        <div className="divide-y divide-neutral-200">
          {filtered.map((d) => (
            <div key={d.id} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
              <div className="col-span-3 text-ink">{d.company}</div>
              <div className="col-span-3 text-neutral-600">{d.docName}</div>
              <div className="col-span-2">{docStatusBadge(d.status)}</div>
              <div className="col-span-1 text-xs text-neutral-600">{d.uploadedBy}</div>
              <div className="col-span-1 font-mono text-xs text-neutral-500">{d.date}</div>
              <div className="col-span-2 flex justify-end gap-1.5">
                {d.status === 'Pending' && (
                  <button onClick={() => setAssignTarget(d.id)} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-brand">
                    <UserCheck size={11} /> Assign
                  </button>
                )}
                {d.status === 'Draft Pending Client Review' && (
                  <button onClick={() => setStatus(d.id, 'Awaiting Platform Verification')} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-neutral-300 text-neutral-600">
                    <Eye size={11} /> Review Draft
                  </button>
                )}
                {d.status === 'Awaiting Platform Verification' && (
                  <>
                    <button onClick={() => setStatus(d.id, 'Verified')} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-brand">
                      <Check size={11} /> Verify
                    </button>
                    <button onClick={() => setRejectTarget(d.id)} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-neutral-300 text-neutral-600">
                      <X size={11} /> Reject
                    </button>
                    <button onClick={() => setStatus(d.id, 'Pending')} className="inline-flex items-center px-2 py-1 text-[11px] border border-neutral-300 text-neutral-600" title="Request Revision">
                      <RefreshCw size={11} />
                    </button>
                  </>
                )}
                {d.status === 'Verified' && (
                  <>
                    <button className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-neutral-300 text-neutral-600">
                      <Eye size={11} /> View
                    </button>
                    <button onClick={() => setStatus(d.id, 'Closed')} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-neutral-300 text-neutral-600">
                      <Archive size={11} /> Archive
                    </button>
                  </>
                )}
                {(d.status === 'Closed' || d.status === 'Closed - Rejected') && (
                  <span className="text-[11px] text-neutral-400">Archived</span>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="px-6 py-10 text-center text-sm text-muted">No documents match this filter.</div>
          )}
        </div>
      </div>
      )}

      {/* Assign to Agent modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setAssignTarget(null)} aria-hidden />
          <div className="relative bg-surface border border-neutral-200 w-full max-w-sm animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <h2 className="text-sm font-semibold text-ink">Assign to Agent</h2>
              <button onClick={() => setAssignTarget(null)} className="text-neutral-400 hover:text-ink"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <p className="text-xs text-muted">Select a compliance agent to handle this document request. The agent will be notified and the document status will change to "Draft Pending Client Review".</p>
              <div>
                <label className="label-above">Select Agent</label>
                <select className="input-flat">
                  {agentPartners.filter((a) => a.status === 'Active').map((a) => (
                    <option key={a.id}>{a.name} — {a.country}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setAssignTarget(null)} className="btn-secondary">Cancel</button>
                <button onClick={handleAssign} className="btn-primary">Assign Agent</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setRejectTarget(null)} aria-hidden />
          <div className="relative bg-surface border border-neutral-200 w-full max-w-sm animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <h2 className="text-sm font-semibold text-ink">Reject Document</h2>
              <button onClick={() => setRejectTarget(null)} className="text-neutral-400 hover:text-ink"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <p className="text-xs text-muted">The founder will see this rejection reason and can re-upload the document.</p>
              <div>
                <label className="label-above">Rejection Reason</label>
                <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="input-flat" rows={3} placeholder="Explain why this document is being rejected..." />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setRejectTarget(null)} className="btn-secondary">Cancel</button>
                <button onClick={handleReject} className="btn-primary">Reject Document</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* --------------------------- Agent Tracker --------------------------- */

function AgentTracker() {
  const [requests, setRequests] = useState(agentRequestTimeline)
  const [progressTarget, setProgressTarget] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data, error } = await agentRequestsApi.list()
      if (!mounted) return
      if (!error && data && data.length > 0) {
        setRequests(data.map((r) => ({
          id: r.id,
          agentName: r.agent_partners?.name || 'Unassigned',
          document: r.document_name,
          company: r.companies?.name || 'Unknown',
          date: (r.assigned_date || '').split('T')[0],
          status: r.status,
          timeline: {
            assigned: (r.assigned_date || '').split('T')[0],
            draftUploaded: r.draft_uploaded_date ? r.draft_uploaded_date.split('T')[0] : null,
            clientApproved: r.client_approved_date ? r.client_approved_date.split('T')[0] : null,
          },
        })))
      }
      setLoading(false)
    })()
    return () => { mounted = false }
  }, [])

  if (loading) return <div className="p-8 lg:p-10"><SkeletonTable rows={5} cols={6} /></div>

  const setStatus = (id, status) => setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))

  const agentStatusBadge = (s) => {
    const map = {
      Assigned: 'border-amber-300 text-amber-700 bg-amber-50',
      Drafting: 'border-blue-300 text-blue-700 bg-blue-50',
      'Draft Ready': 'border-violet-300 text-violet-700 bg-violet-50',
      'Client Review': 'border-cyan-300 text-cyan-700 bg-cyan-50',
      Finalized: 'border-emerald-300 text-emerald-700 bg-emerald-50',
    }
    return <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${map[s] || 'border-neutral-300 text-neutral-600 bg-neutral-50'}`}>{s}</span>
  }

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Agent Request Tracker</h1>
        <p className="text-sm text-muted mt-1">Track every agent-assisted document request with full timeline visibility.</p>
      </div>
      <div className="surface">
        <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
          <div className="col-span-3">Agent Name</div>
          <div className="col-span-3">Document</div>
          <div className="col-span-2">Company</div>
          <div className="col-span-2 text-center">Status</div>
          <div className="col-span-1">Assigned</div>
          <div className="col-span-1 text-right">Action</div>
        </div>
        <div className="divide-y divide-neutral-200">
          {requests.map((r) => (
            <div key={r.id} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
              <div className="col-span-3 text-ink">{r.agentName}</div>
              <div className="col-span-3 text-neutral-600">{r.document}</div>
              <div className="col-span-2 text-neutral-600">{r.company}</div>
              <div className="col-span-2 text-center">{agentStatusBadge(r.status)}</div>
              <div className="col-span-1 font-mono text-xs text-neutral-500">{r.timeline.assigned}</div>
              <div className="col-span-1 text-right">
                <button onClick={() => setProgressTarget(r)} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-neutral-300 text-neutral-600 hover:text-brand hover:border-brand transition-colors">
                  <Clock size={11} /> Progress
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Check Progress modal */}
      {progressTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setProgressTarget(null)} aria-hidden />
          <div className="relative bg-surface border border-neutral-200 w-full max-w-md animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <h2 className="text-sm font-semibold text-ink">Agent Progress Timeline</h2>
              <button onClick={() => setProgressTarget(null)} className="text-neutral-400 hover:text-ink"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">{progressTarget.document}</p>
                <p className="text-xs text-muted">{progressTarget.company} · {progressTarget.agentName}</p>
              </div>
              <div className="space-y-3 pt-2">
                <TimelineRow label="Assigned Date" value={progressTarget.timeline.assigned} done />
                <TimelineRow label="Draft Uploaded Date" value={progressTarget.timeline.draftUploaded} done={!!progressTarget.timeline.draftUploaded} />
                <TimelineRow label="Client Approved Date" value={progressTarget.timeline.clientApproved} done={!!progressTarget.timeline.clientApproved} />
              </div>
              <div className="pt-3 border-t border-neutral-200">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Current Status</span>
                <div className="mt-1.5">{agentStatusBadge(progressTarget.status)}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function TimelineRow({ label, value, done }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {done ? <Check size={14} className="text-emerald-600" /> : <Clock size={14} className="text-neutral-300" />}
        <span className="text-xs text-neutral-600">{label}</span>
      </div>
      <span className={`font-mono text-xs ${done ? 'text-ink' : 'text-neutral-300'}`}>{value || '—'}</span>
    </div>
  )
}

/* --------------------------- Investor Directory --------------------------- */

function InvestorDirectory() {
  const [investors, setInvestors] = useState(platformInvestors)
  const [profileTarget, setProfileTarget] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data, error } = await accessRequestsApi.listAll()
      if (!mounted) return
      if (!error && data && data.length > 0) {
        setInvestors(data.map((r) => ({
          id: r.id,
          name: r.investor_name,
          fund: r.investor_fund || 'Independent',
          email: r.investor_email,
          role: r.investor_role || 'Investor',
          stageFocus: r.stage_focus || [],
          checkSize: r.check_size || '—',
          status: r.account_status || 'Active',
        })))
      }
      setLoading(false)
    })()
    return () => { mounted = false }
  }, [])

  if (loading) return <div className="p-8 lg:p-10"><SkeletonTable rows={5} cols={7} /></div>
  const setInvestorStatus = (id, status) => setInvestors((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)))

  const investorStatusBadge = (s) => {
    const map = {
      Verified: 'border-emerald-300 text-emerald-700 bg-emerald-50',
      'Pending Verification': 'border-amber-300 text-amber-700 bg-amber-50',
      Suspended: 'border-rose-300 text-rose-700 bg-rose-50',
      Active: 'border-emerald-300 text-emerald-700 bg-emerald-50',
    }
    return <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${map[s] || 'border-neutral-300 text-neutral-600 bg-neutral-50'}`}>{s}</span>
  }

  // Mock data for the advanced profile modal
  const profileData = profileTarget ? {
    ...profileTarget,
    companiesRequested: ['Acme Innovations Ltd', 'Northwind Labs', 'Maple Fintech'],
    companiesApproved: ['Northwind Labs', 'Maple Fintech'],
    timeline: [
      { action: 'Access requested for Acme Innovations Ltd', date: '2026-01-15 10:32' },
      { action: 'Access requested for Northwind Labs', date: '2026-01-14 14:18' },
      { action: 'Approved for Northwind Labs', date: '2026-01-14 16:45' },
      { action: 'Access requested for Maple Fintech', date: '2026-01-12 09:22' },
      { action: 'Approved for Maple Fintech', date: '2026-01-13 11:10' },
    ],
  } : null

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Investor Directory</h1>
        <p className="text-sm text-muted mt-1">All investors who have requested access to company vaults.</p>
      </div>
      <div className="surface">
        <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
          <div className="col-span-2">Name</div>
          <div className="col-span-2">Fund</div>
          <div className="col-span-2">Email</div>
          <div className="col-span-1">Role</div>
          <div className="col-span-2">Stage Focus</div>
          <div className="col-span-1">Check Size</div>
          <div className="col-span-1 text-center">Status</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>
        <div className="divide-y divide-neutral-200">
          {investors.map((i) => (
            <div key={i.id} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
              <div className="col-span-2 text-ink">{i.name}</div>
              <div className="col-span-2 text-neutral-600">{i.fund}</div>
              <div className="col-span-2 text-neutral-600 text-xs">{i.email}</div>
              <div className="col-span-1 text-xs text-neutral-600">{i.role}</div>
              <div className="col-span-2 text-xs text-neutral-600">{i.stageFocus.join(', ')}</div>
              <div className="col-span-1 text-xs text-neutral-600">{i.checkSize}</div>
              <div className="col-span-1 text-center">{investorStatusBadge(i.status)}</div>
              <div className="col-span-1 flex justify-end gap-1">
                <button onClick={() => setProfileTarget(i)} className="text-[11px] text-brand hover:text-brand-dark">View</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Advanced Investor Profile Modal */}
      {profileData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setProfileTarget(null)} aria-hidden />
          <div className="relative bg-surface border border-neutral-200 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 sticky top-0 bg-surface">
              <h2 className="text-sm font-semibold text-ink">Investor Profile — {profileData.name}</h2>
              <button onClick={() => setProfileTarget(null)} className="text-neutral-400 hover:text-ink"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-5">
              {/* Profile info */}
              <div className="grid grid-cols-2 gap-4">
                <ProfileField label="Full Name" value={profileData.name} />
                <ProfileField label="Fund" value={profileData.fund} />
                <ProfileField label="Email" value={profileData.email} mono />
                <ProfileField label="Role" value={profileData.role} />
                <ProfileField label="Check Size" value={profileData.checkSize} mono />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">Stage Focus</p>
                  <div className="flex flex-wrap gap-1.5">
                    {profileData.stageFocus.map((s) => (
                      <span key={s} className="px-2 py-0.5 text-[11px] font-semibold border border-brand-soft bg-brand-soft text-brand">{s}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Companies requested */}
              <div className="pt-4 border-t border-neutral-200">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-2">Companies Requested Access To</p>
                <div className="space-y-1.5">
                  {profileData.companiesRequested.map((c) => (
                    <div key={c} className="flex items-center gap-2 text-sm text-ink">
                      <ChevronRight size={13} className="text-neutral-400" /> {c}
                    </div>
                  ))}
                </div>
              </div>

              {/* Companies approved */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-2">Companies Approved For</p>
                <div className="space-y-1.5">
                  {profileData.companiesApproved.map((c) => (
                    <div key={c} className="flex items-center gap-2 text-sm text-ink">
                      <Check size={13} className="text-emerald-600" /> {c}
                    </div>
                  ))}
                </div>
              </div>

              {/* Request timeline */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-2">Request Timeline</p>
                <div className="space-y-2">
                  {profileData.timeline.map((t, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-brand mt-1.5 shrink-0" />
                      <div>
                        <p className="text-xs text-ink">{t.action}</p>
                        <p className="font-mono text-[10px] text-neutral-500">{t.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status toggle */}
              <div className="pt-4 border-t border-neutral-200">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-2">Account Status</p>
                <div className="flex gap-2">
                  {['Active', 'Pending Verification', 'Suspended'].map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setInvestorStatus(profileData.id, s)
                        setProfileTarget((p) => ({ ...p, status: s }))
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
                        profileData.status === s
                          ? 'border-brand bg-brand-soft text-brand'
                          : 'border-neutral-200 text-neutral-500 hover:text-ink'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ProfileField({ label, value, mono }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1">{label}</p>
      <p className={`text-sm text-ink ${mono ? 'font-mono text-xs' : ''}`}>{value}</p>
    </div>
  )
}

/* --------------------------- Agent Partners --------------------------- */

function AgentPartners() {
  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Agent Partners</h1>
        <p className="text-sm text-muted mt-1">Registered compliance agents by country.</p>
      </div>
      <div className="surface">
        <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
          <div className="col-span-4">Agent Name</div>
          <div className="col-span-2">Country</div>
          <div className="col-span-2 text-center">Commission Rate</div>
          <div className="col-span-2 text-center">Requests Handled</div>
          <div className="col-span-2 text-center">Status</div>
        </div>
        <div className="divide-y divide-neutral-200">
          {agentPartners.map((a) => (
            <div key={a.id} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
              <div className="col-span-4 text-ink">{a.name}</div>
              <div className="col-span-2 text-neutral-600">{a.country}</div>
              <div className="col-span-2 text-center font-mono text-xs text-neutral-600">{a.commissionRate}</div>
              <div className="col-span-2 text-center font-mono text-xs text-neutral-600">{a.requestsHandled}</div>
              <div className="col-span-2 text-center">
                <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${a.status === 'Active' ? 'border-emerald-300 text-emerald-700 bg-emerald-50' : 'border-neutral-300 text-neutral-600 bg-neutral-50'}`}>
                  {a.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* --------------------------- Platform Settings --------------------------- */

function PlatformSettings() {
  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Platform Settings</h1>
        <p className="text-sm text-muted mt-1">Configure subscription tiers, agent rates, and branding.</p>
      </div>

      <div className="surface p-7 max-w-2xl space-y-7">
        <h3 className="text-sm font-semibold text-ink">Subscription Tiers</h3>
        <div className="space-y-4">
          {[
            { name: 'Starter', price: 29, features: '3 tokens, 5 docs' },
            { name: 'Professional', price: 79, features: 'Unlimited tokens, 5 members' },
            { name: 'Enterprise', price: 199, features: 'Everything + API + white-label' },
          ].map((tier) => (
            <div key={tier.name} className="grid grid-cols-3 gap-4 items-center">
              <div className="text-sm text-ink">{tier.name}</div>
              <input type="number" defaultValue={tier.price} className="input-flat font-mono" />
              <span className="text-xs text-muted">{tier.features}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="surface p-7 max-w-2xl space-y-5">
        <h3 className="text-sm font-semibold text-ink">Agent Commission</h3>
        <div>
          <label className="label-above">Default Commission Rate (%)</label>
          <input type="number" defaultValue="12" className="input-flat font-mono" />
        </div>
        <div>
          <label className="label-above">Agent Fee per Request ($)</label>
          <input type="number" defaultValue="50" className="input-flat font-mono" />
        </div>
      </div>

      <div className="surface p-7 max-w-2xl space-y-5">
        <h3 className="text-sm font-semibold text-ink">Platform Branding</h3>
        <div>
          <label className="label-above">Platform Name</label>
          <input type="text" defaultValue="Bizos Suite" className="input-flat" />
        </div>
        <div>
          <label className="label-above">Default Billing Currency</label>
          <select className="input-flat" defaultValue="USD">
            <option value="USD">$ USD</option>
            <option value="NGN">₦ NGN</option>
            <option value="EUR">€ EUR</option>
            <option value="GBP">£ GBP</option>
          </select>
        </div>
        <button className="btn-primary">Save Settings</button>
      </div>
    </div>
  )
}
