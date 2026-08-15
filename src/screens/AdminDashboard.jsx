import { useState, useEffect } from 'react'
import { ArrowRight, Plus, Users, Plus as PlusIcon, Trash2, ArrowLeft, FileText } from 'lucide-react'
// OLD - remove this import
// import KpiCard from '../components/KpiCard'
import TransactionsTable from '../components/TransactionsTable'
import LegalCompliance from '../components/LegalCompliance'
import ProfileBanner from '../components/ProfileBanner'
// OLD - remove this import
// import ComplianceSnapshot from '../components/ComplianceSnapshot'
import LedgerOverlay from '../components/LedgerOverlay'
import DocumentApproval from '../components/DocumentApproval'
import Approvals from './Approvals'
import Billing from './Billing'
import InvestorPortal from './InvestorPortal'
import AuditLogs from './AuditLogs'
import LegalScreen from './LegalScreen'
import ProfileScreen from './ProfileScreen'
import Integrations from './Integrations'
import Brand from './Brand'
import Preferences from './Preferences'
import Discover from './Discover'
import ChatScreen from './ChatScreen'
import AgentDashboard from './AgentDashboard'
import { useLedger } from '../lib/LedgerContext'
import { legalCompliance, demoLegalCompliance, governanceDocs } from '../data/seed'
import { vaultApi, documentsApi } from '../lib/api'
import { TasksTab } from './StaffWorkspace'
import { formatCurrency } from '../lib/format'
import { useAuth } from '../hooks/useAuth'
import { staffApi } from '../lib/api'

// ✅ NEW - Dashboard components
import KpiCard from '../components/dashboard/KpiCard'
import ComplianceGauge from '../components/dashboard/ComplianceGauge'
import DocumentProgress from '../components/dashboard/DocumentProgress'
import QuickActions from '../components/dashboard/QuickActions'

const TIMEFRAMES = ['Monthly', 'Quarterly', 'Yearly']
const SCALE = { Monthly: 1, Quarterly: 3, Yearly: 12 }

export default function AdminDashboard({
  activeTab,
  onNavigate,
  profileComplete,
  profile,
  isPremium,
  onSaveProfile,
  onUpgrade,
  country,
  currency = 'NGN',
  dateFormat = 'DD/MM/YYYY',
  companyName,
  onAgentRequest,
  demoMode = false,
  prefs,
  onSavePrefs,
}) {
  const tab = activeTab || 'dashboard'
  const [isPublic, setIsPublic] = useState(false)
  const { user, company: authCompany } = useAuth()
  const companyId = authCompany?.id
  const userId = user?.id

  if (tab === 'audit-logs') return <AuditLogs onNavigate={onNavigate} />
  if (tab === 'messages') return <ChatScreen onNavigate={onNavigate} />
  if (tab === 'agent-projects' || tab === 'agent-chat' || tab === 'agent-profile' || tab === 'agent-upload')
    return <AgentDashboard activeTab={tab} onNavigate={onNavigate} />
  if (tab === 'legal') return <LegalScreen country={country} companyName={companyName} onAgentRequest={onAgentRequest} companyId={companyId} currentPlan={authCompany?.subscription_tier || 'growth'} onNavigateBilling={() => onNavigate?.('billing')} onNavigate={onNavigate} />
  if (tab === 'tokens' || tab === 'investor')
    return (
      <InvestorPortal
        compliance={legalCompliance}
        profileComplete={profileComplete}
        isPremium={isPremium}
        onUpgrade={onUpgrade}
        currency={currency}
        companyId={companyId}
        onNavigate={onNavigate}
      />
    )
  if (tab === 'profile') return <ProfileScreen profile={profile} onSave={onSaveProfile} companyId={companyId} userId={userId} onNavigate={onNavigate} />
  if (tab === 'integrations') return <Integrations onNavigate={onNavigate} />
  if (tab === 'preferences') return <Preferences prefs={prefs} onSave={onSavePrefs} onNavigate={onNavigate} />
  if (tab === 'approvals') return <Approvals companyId={companyId} onNavigate={onNavigate} />
  if (tab === 'tasks') return <AdminTasksPanel />
  if (tab === 'staff') return <StaffManagement companyId={companyId} />
  if (tab === 'reports') return <ReportsView currency={currency} onNavigate={onNavigate} />
  if (tab === 'ledger') return <LedgerRoute currency={currency} dateFormat={dateFormat} onNavigate={onNavigate} />
  if (tab === 'brand') return <Brand companyName={companyName} isPublic={isPublic} onTogglePublic={setIsPublic} companyId={companyId} onNavigate={onNavigate} />
  if (tab === 'billing') return <Billing currentPlan={authCompany?.subscription_tier || 'growth'} onNavigateBilling={() => {}} companyId={companyId} onNavigate={onNavigate} />
  if (tab === 'discover') return <Discover />

  return (
    <DashboardView
      onNavigate={onNavigate}
      profileComplete={profileComplete}
      currency={currency}
      dateFormat={dateFormat}
      companyName={companyName}
      demoMode={demoMode}
      companyId={companyId}
    />
  )
}

function DashboardView({ onNavigate, profileComplete, currency, dateFormat, companyName, demoMode, companyId }) {
  const { kpis, transactions } = useLedger()
  const [timeframe, setTimeframe] = useState('Monthly')
  const [ledgerOpen, setLedgerOpen] = useState(false)
  const [docCount, setDocCount] = useState(0)
  const [docTotal, setDocTotal] = useState(governanceDocs.length)
  const [docs, setDocs] = useState([])
  const [showAddModal, setShowAddModal] = useState(false)

  // Calculate health score from documents
  const healthScore = docs.length > 0 
    ? Math.round((docs.filter(d => ['uploaded', 'awaiting', 'verified'].includes(d.status)).length / docs.length) * 100)
    : 0

  useEffect(() => {
    if (!companyId) return
    let mounted = true
    ;(async () => {
      const { data, error } = await documentsApi.list(companyId)
      if (!mounted || error || !data) return
      setDocs(data)
      setDocCount(data.length)
      setDocTotal(governanceDocs.length)
    })()
    return () => { mounted = false }
  }, [companyId])

  const recent = transactions.slice(0, 6)
  const hasTransactions = transactions.length > 0

  const scaledKpis = kpis.map((k) => ({
    ...k,
    displayValue: formatCurrency(Math.round(k.value * SCALE[timeframe]), currency),
    delta: Math.round(k.delta * SCALE[timeframe]),
  }))

  // Quick actions
  const quickActions = [
    { 
      id: 'add-transaction', 
      label: 'Add Transaction', 
      icon: Plus, 
      color: 'bg-brand-soft text-brand',
      onClick: () => setShowAddModal(true) 
    },
    { 
      id: 'upload-document', 
      label: 'Upload Document', 
      icon: FileText, 
      color: 'bg-teal-soft text-teal',
      onClick: () => onNavigate?.('legal') 
    },
    { 
      id: 'generate-token', 
      label: 'Generate Token', 
      icon: 'Key', 
      color: 'bg-gold-soft text-gold',
      onClick: () => onNavigate?.('investor') 
    },
    { 
      id: 'view-investors', 
      label: 'Investor Portal', 
      icon: 'Crown', 
      color: 'bg-purple-soft text-brand',
      onClick: () => onNavigate?.('investor') 
    },
  ]

  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
        <p className="text-sm text-muted mt-1">Financial overview for {companyName}</p>
      </div>

      {/* Profile Banner */}
      {!profileComplete && <ProfileBanner onNavigate={onNavigate} />}

      {/* Governance Score + Document Progress - NEW LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <ComplianceGauge 
            score={healthScore} 
            label="Governance Health Score"
            size="lg"
          />
        </div>
        <div className="lg:col-span-2">
          <DocumentProgress 
            documents={docs} 
            total={docTotal} 
            onViewAll={() => onNavigate?.('legal')} 
          />
        </div>
      </div>

      {/* Quick Actions - NEW */}
      <QuickActions actions={quickActions} />

      {/* Financial KPIs */}
      {hasTransactions && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500">Financial KPIs</h2>
            <div className="flex border border-neutral-200 bg-surface">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-4 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand ${
                    timeframe === tf ? 'bg-brand text-white' : 'text-neutral-500 hover:text-ink'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
          
          {/* ✅ NEW - Enhanced KPI Cards with 4-column layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {scaledKpis.map((k) => (
              <KpiCard 
                key={k.id} 
                label={k.label} 
                value={k.displayValue} 
                delta={k.delta} 
                type={k.id}
                icon={k.id === 'income' ? '📈' : k.id === 'expenses' ? '📊' : '🎯'}
              />
            ))}
          </div>
        </>
      )}

      {/* Empty State */}
      {!hasTransactions && (
        <div className="surface p-10 text-center">
          <FileText size={32} className="text-neutral-300 mx-auto mb-4" />
          <p className="text-sm font-semibold text-ink">No transactions yet</p>
          <p className="text-xs text-muted mt-1 mb-5">Record your first transaction to start tracking your financial activity.</p>
          <button className="btn-primary flex items-center gap-2 mx-auto" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Add Transaction
          </button>
        </div>
      )}

      {/* Revenue Trend */}
      {hasTransactions && (
        <>
          <div className="surface p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-semibold text-ink">Revenue Trend</h2>
              <div className="flex border border-neutral-200">
                {TIMEFRAMES.map((tf) => (
                  <button key={tf} onClick={() => setTimeframe(tf)} className={`px-3 py-1 text-xs font-semibold transition-colors ${timeframe === tf ? 'bg-brand text-white' : 'text-neutral-500 hover:text-ink'}`}>
                    {tf}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-end gap-2 h-40">
              {(() => {
                const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan']
                const vals = [38, 42, 45, 41, 48, 52, 45]
                const max = Math.max(...vals)
                return vals.map((v, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-mono text-neutral-500">{v}M</span>
                    <div className="w-full bg-brand/80 hover:bg-brand transition-all duration-300" style={{ height: `${(v / max) * 100}%` }} />
                    <span className="text-[10px] text-muted">{months[i]}</span>
                  </div>
                ))
              })()}
            </div>
          </div>
        </>
      )}

      {/* Transactions + Legal Compliance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {hasTransactions ? (
            <TransactionsTable rows={recent} onViewAll={() => setLedgerOpen(true)} />
          ) : (
            <div className="surface p-6">
              <h3 className="text-sm font-semibold text-ink mb-2">Recent Transactions</h3>
              <p className="text-xs text-muted">Transactions will appear here once you add them.</p>
            </div>
          )}
        </div>
        <div className="space-y-6">
          <LegalCompliance items={demoMode ? demoLegalCompliance : legalCompliance} />
          <InvestorPortalCard onNavigate={onNavigate} companyId={companyId} />
        </div>
      </div>

      {/* Add Transaction Button */}
      <div className="flex justify-start">
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      {/* Ledger Overlay */}
      <LedgerOverlay open={ledgerOpen || showAddModal} onClose={() => { setLedgerOpen(false); setShowAddModal(false) }} role="admin" currency={currency} dateFormat={dateFormat} />
    </div>
  )
}

function LedgerRoute({ currency, dateFormat, onNavigate }) {
  const [open, setOpen] = useState(true)
  
  return (
    <div className="p-4 sm:p-8 lg:p-10 animate-fade-in">
      {/* ✅ Page Header with Back Button */}
      <div className="mb-6">
        {/* <button 
          onClick={() => onNavigate?.('dashboard')} 
          className="btn-ghost text-xs flex items-center gap-1.5 mb-4"
        >
          <ArrowLeft size={14} /> Back to Dashboard
        </button> */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ink">Ledger</h1>
            <p className="text-sm text-muted mt-1">Full historical ledger with time filters.</p>
          </div>
        </div>
      </div>
      
      {/* ✅ LedgerOverlay as a page component (not a modal) */}
      <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white">
        <LedgerOverlay 
          open={open} 
          onClose={() => { 
            setOpen(false); 
            onNavigate?.('dashboard') 
          }} 
          role="admin" 
          currency={currency} 
          dateFormat={dateFormat}
          isPageMode={true}  // ✅ New prop - render as page not modal
        />
      </div>
    </div>
  )
}

function ReportsView({ currency, onNavigate }) {
  const { kpis } = useLedger()
  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 animate-fade-in">
      <div>
        {/* <button onClick={() => onNavigate?.('dashboard')} className="btn-ghost text-xs flex items-center gap-1.5 mb-4">
          <ArrowLeft size={14} /> Back to Dashboard
        </button> */}
        <h1 className="text-2xl font-bold text-ink">Reports</h1>
        <p className="text-sm text-muted mt-1">Financial summary across periods.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {kpis.map((k) => (
          <div key={k.id} className="surface p-5">
            <p className="text-xs text-muted">{k.label}</p>
            <p className="text-2xl font-bold text-ink mt-1">{formatCurrency(k.value, currency)}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function StaffManagement({ companyId }) {
  const [staff, setStaff] = useState([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!companyId) { setLoading(false); return }
    let mounted = true
    ;(async () => {
      const { data, error } = await staffApi.list(companyId)
      if (!mounted) return
      if (!error && data) setStaff(data)
      setLoading(false)
    })()
    return () => { mounted = false }
  }, [companyId])

  const addStaff = async (e) => {
    e.preventDefault()
    if (!name || !email || !companyId) return
    const { data, error } = await staffApi.create({ company_id: companyId, name, email, role: 'staff', permissions: ['read'] })
    if (error) return
    setStaff((prev) => [...prev, data])
    setName(''); setEmail('')
  }

  const removeStaff = async (id) => {
    setStaff((prev) => prev.filter((s) => s.id !== id))
    await staffApi.remove(id)
  }

  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2"><Users size={22} /> Staff Management</h1>
        <p className="text-sm text-muted mt-1">Manage your team members and their access.</p>
      </div>

      <form onSubmit={addStaff} className="surface p-6 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="label-above">Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-flat min-h-[44px]" placeholder="Full name" />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="label-above">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-flat min-h-[44px]" placeholder="email@company.com" />
        </div>
        <button type="submit" className="btn-primary flex items-center gap-1.5 min-h-[44px]"><PlusIcon size={14} /> Add Staff</button>
      </form>

      <div className="surface overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
            <div className="col-span-4">Name</div>
            <div className="col-span-4">Email</div>
            <div className="col-span-3">Role</div>
            <div className="col-span-1 text-right">Action</div>
          </div>
          <div className="divide-y divide-neutral-200">
            {loading && (
              <div className="px-6 py-10 text-center text-sm text-muted">Loading staff...</div>
            )}
            {!loading && staff.length === 0 && (
              <div className="px-6 py-12 text-center">
                <Users size={28} className="text-neutral-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-ink">No staff members yet</p>
                <p className="text-xs text-muted mt-1">Invite team members using the form above to give them workspace access.</p>
              </div>
            )}
            {!loading && staff.map((s) => (
              <div key={s.id} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
                <div className="col-span-4 text-ink">{s.name}</div>
                <div className="col-span-4 text-neutral-600">{s.email}</div>
                <div className="col-span-3 text-neutral-600">{s.role}</div>
                <div className="col-span-1 text-right">
                  <button onClick={() => removeStaff(s.id)} className="text-neutral-400 hover:text-rose-600 min-h-[44px] min-w-[44px] flex items-center justify-center" aria-label={`Remove ${s.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function DocumentApprovalPanel() {
  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Document Approvals</h1>
        <p className="text-sm text-muted mt-1">Review and approve staff-submitted documents.</p>
      </div>
      <DocumentApproval />
    </div>
  )
}

function AdminTasksPanel() {
  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Compliance Tasks</h1>
        <p className="text-sm text-muted mt-1">Assign and manage compliance tasks for your team.</p>
      </div>
      <TasksTab isAdmin={true} />
    </div>
  )
}

function InvestorPortalCard({ onNavigate, companyId }) {
  const [tokenCount, setTokenCount] = useState(0)
  const [lastAccessed, setLastAccessed] = useState('—')

  useEffect(() => {
    if (!companyId) return
    let mounted = true
    ;(async () => {
      const { data, error } = await vaultApi.listTokens(companyId)
      if (!mounted || error || !data) return
      setTokenCount(data.length)
      if (data.length > 0) {
        const latest = data[0]
        setLastAccessed((latest.created_at || '').split('T')[0] || '—')
      }
    })()
    return () => { mounted = false }
  }, [companyId])

  return (
    <div className="surface p-6">
      <h3 className="text-sm font-semibold text-ink mb-1">Investor Portal</h3>
      <p className="text-xs text-muted mb-5">
        Active Links: <span className="font-mono text-ink">{tokenCount}</span> | Last accessed: <span className="font-mono text-xs">{lastAccessed}</span>
      </p>
      <div className="flex gap-2">
        <button className="btn-secondary text-xs flex items-center gap-1.5" onClick={() => onNavigate?.('investor')}>
          Manage Access <ArrowRight size={12} />
        </button>
        <button className="btn-primary text-xs" onClick={() => onNavigate?.('investor')}>Generate</button>
      </div>
    </div>
  )
}