import { useState, useEffect } from 'react'
import { Globe, TrendingUp, ArrowRight, ShieldAlert } from 'lucide-react'
import { formatCurrency } from '../lib/format'
import AccessRequestModal from '../components/AccessRequestModal'
import InvestorVault from './InvestorVault'
import { SkeletonCardGrid } from '../components/ui/Skeleton'
import { useToast } from '../lib/ToastContext'
import { companiesApi, accessRequestsApi } from '../lib/api'

function readinessColor(score) {
  if (score >= 70) return 'text-emerald-700 bg-emerald-50 border-emerald-300'
  if (score >= 41) return 'text-amber-700 bg-amber-50 border-amber-300'
  return 'text-rose-700 bg-rose-50 border-rose-300'
}

export default function Discover({ onAccessRequest }) {
  const [modalTarget, setModalTarget] = useState(null)
  const [pendingRequests, setPendingRequests] = useState({})
  const [vaultToken, setVaultToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [companies, setCompanies] = useState([])
  const { toast } = useToast()

  useEffect(() => {
    let mounted = true
    const loadCompanies = async () => {
      setLoading(true)
      setLoadError('')
      const { data, error } = await companiesApi.listPublic()
      if (!mounted) return
      if (error) {
        setCompanies([])
        setLoadError(error.message || 'We could not load public companies. Please try again.')
      } else {
        setCompanies((data || []).map((c) => ({
          ...c,
          pitch: c.pitch || `${c.industry || 'Business'} based in ${c.country || 'an undisclosed location'}`,
          traction: c.traction || `${c.governance_score || 0}% governance score`,
          readiness: c.readiness_score || c.governance_score || 0,
        })))
      }
      setLoading(false)
    }
    loadCompanies()
    return () => { mounted = false }
  }, [])

  const handleRequest = (company) => setModalTarget(company)

  const handleSubmit = async (payload) => {
    if (!modalTarget) return
    const company = modalTarget
    const { error } = await accessRequestsApi.create({
      company_id: company.id,
      investor_name: payload.name,
      investor_fund: payload.fund,
      investor_email: payload.email,
      investor_role: payload.role,
      stage_focus: payload.stageFocus || [],
      check_size: payload.checkSize,
    })

    if (error) {
      toast(`Access request could not be sent: ${error.message || error}`, 'error')
      return
    }

    setPendingRequests((prev) => ({ ...prev, [company.id]: true }))
    onAccessRequest?.({ ...payload, companyId: company.id, companyName: company.name })
    toast(`Access request sent to ${company.name}. You will receive access only after approval.`, 'success')
    setModalTarget(null)
  }

  if (vaultToken) {
    return <InvestorVault token={vaultToken} onExit={() => setVaultToken(null)} />
  }

  return (
    <div className="min-h-full bg-neutral-50">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 bg-brand flex items-center justify-center"><Globe size={18} className="text-white" /></div>
            <h1 className="text-2xl font-bold text-ink">Discover</h1>
          </div>
          <p className="text-sm text-muted">Companies that have chosen to publish their profiles. Request access to a company vault when you want to review information shared with approved investors.</p>
        </div>

        <div className="border border-amber-200 bg-amber-50 px-5 py-3 flex items-start gap-2.5 mb-8">
          <ShieldAlert size={16} className="text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-800">Businesses listed on this platform are not vetted or endorsed by Bizos Suite. All investment decisions are solely at your own risk.</p>
        </div>

        {loading ? <SkeletonCardGrid count={6} /> : loadError ? (
          <div className="surface p-8 text-center"><h3 className="font-semibold text-ink">Discover is unavailable right now</h3><p className="text-sm text-muted mt-2">{loadError}</p><button className="btn-secondary text-sm mt-5" onClick={() => window.location.reload()}>Try again</button></div>
        ) : companies.length === 0 ? (
          <div className="surface p-10 text-center"><h3 className="font-semibold text-ink">No public companies yet</h3><p className="text-sm text-muted mt-2">Companies that choose to publish their profile will appear here.</p></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {companies.map((c) => {
              const pending = pendingRequests[c.id]
              return <div key={c.id} className="surface p-6 flex flex-col">
                <div className="flex items-start justify-between mb-3"><div><h3 className="text-sm font-semibold text-ink">{c.name}</h3><p className="text-xs text-neutral-500 mt-0.5">{c.country || '—'} · {c.industry || '—'}</p></div><span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${readinessColor(c.readiness)}`}><TrendingUp size={10} className="mr-1" /> {c.readiness}%</span></div>
                <p className="text-xs text-muted leading-relaxed mb-4 flex-1">{c.pitch}</p>
                <div className="flex items-center justify-between mb-4 text-xs"><span className="text-neutral-500">Governance</span><span className="font-mono text-ink">{c.traction}</span></div>
                <button onClick={() => handleRequest(c)} disabled={pending} className={pending ? 'btn-secondary text-xs' : 'btn-primary text-xs flex items-center gap-1.5 justify-center'}>{pending ? 'Access Request Pending Approval' : <>Request Vault Access <ArrowRight size={12} /></>}</button>
              </div>
            })}
          </div>
        )}

        <AccessRequestModal open={!!modalTarget} onClose={() => setModalTarget(null)} company={modalTarget} onSubmit={handleSubmit} />
      </div>
    </div>
  )
}
