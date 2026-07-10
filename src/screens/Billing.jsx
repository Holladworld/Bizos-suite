import { useState, useEffect } from 'react'
import { CreditCard, Coins, FileText, Check, ArrowRight, Receipt, ArrowLeft } from 'lucide-react'
import ServiceTokenModal from '../components/ServiceTokenModal'
import { useToast } from '../lib/ToastContext'
import { formatCurrency } from '../lib/format'
import { subscriptionsApi, tokensApi, invoicesApi } from '../lib/api'

const PLANS = [
  {
    id: 'seed',
    name: 'Seed Plan',
    price: 12000,
    features: ['Corporate & Structure', 'Core Financials', '2 Agent Tokens / month', 'Basic Ledger'],
    unlocked: ['Corporate & Structure', 'Core Financials'],
  },
  {
    id: 'growth',
    name: 'Growth Plan',
    price: 35000,
    features: ['Everything in Seed', 'Team & Human Capital', '5 Agent Tokens / month', 'Advanced Reports', 'Audit Logs'],
    unlocked: ['Corporate & Structure', 'Core Financials', 'Team & Human Capital'],
    highlight: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise Plan',
    price: 99000,
    features: ['Everything in Growth', 'Risk, Compliance & ESG', 'Legal & Protection', 'Unlimited Tokens', 'White-label + API'],
    unlocked: ['Corporate & Structure', 'Core Financials', 'Team & Human Capital', 'Risk, Compliance & ESG', 'Legal & Protection'],
  },
]

const INVOICES = [
  { id: 'INV-2026-0042', service: 'Growth Plan Subscription', amount: 35000, date: '2026-01-15', status: 'Paid' },
  { id: 'INV-2026-0041', service: 'Agent Service Token x3', amount: 45000, date: '2026-01-10', status: 'Paid' },
  { id: 'INV-2026-0040', service: 'Growth Plan Subscription', amount: 35000, date: '2025-12-15', status: 'Paid' },
  { id: 'INV-2026-0039', service: 'Agent Service Token x1', amount: 15000, date: '2025-12-08', status: 'Pending' },
  { id: 'INV-2025-0038', service: 'Growth Plan Subscription', amount: 35000, date: '2025-11-15', status: 'Paid' },
]

const invoiceStatusBadge = (s) => {
  const map = {
    Paid: 'border-emerald-300 text-emerald-700 bg-emerald-50',
    Pending: 'border-amber-300 text-amber-700 bg-amber-50',
  }
  return <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${map[s] || 'border-neutral-300 text-neutral-600 bg-neutral-50'}`}>{s}</span>
}

export default function Billing({ currentPlan = 'growth', onNavigateBilling, companyId, onNavigate }) {
  const [plan, setPlan] = useState(currentPlan)
  const [tokens, setTokens] = useState(2)
  const [tokenModalOpen, setTokenModalOpen] = useState(false)
  const [invoices, setInvoices] = useState(INVOICES)
  const { toast } = useToast()

  useEffect(() => {
    if (!companyId) return
    let mounted = true
    ;(async () => {
      const { data: sub } = await subscriptionsApi.get(companyId)
      if (!mounted) return
      if (sub?.plan) setPlan(sub.plan)
      const { data: wallet } = await tokensApi.getWallet(companyId)
      if (!mounted) return
      if (wallet?.available != null) setTokens(wallet.available)
      const { data: invData } = await invoicesApi.list(companyId)
      if (!mounted) return
      if (invData && invData.length > 0) {
        setInvoices(invData.map((inv) => ({
          id: inv.invoice_id,
          service: inv.service_type,
          amount: inv.amount,
          date: inv.date,
          status: inv.status.charAt(0).toUpperCase() + inv.status.slice(1),
        })))
      }
    })()
    return () => { mounted = false }
  }, [companyId])

  const activePlan = PLANS.find((p) => p.id === plan)

  const handleUpgrade = async (newPlan) => {
    setPlan(newPlan)
    if (companyId) {
      const { error } = await subscriptionsApi.createOrUpgrade(companyId, newPlan)
      if (error) toast('Upgrade failed: ' + error, 'error')
      else toast(`Workspace upgraded to ${PLANS.find((p) => p.id === newPlan).name}.`, 'success')
    } else {
      toast(`Workspace upgraded to ${PLANS.find((p) => p.id === newPlan).name}.`, 'success')
    }
  }

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        {onNavigate && (
          <button onClick={() => onNavigate('dashboard')} className="btn-ghost text-xs flex items-center gap-1.5 mb-4">
            <ArrowLeft size={14} /> Back to Dashboard
          </button>
        )}
        <h1 className="text-2xl font-bold text-ink">Billing &amp; Subscription</h1>
        <p className="text-sm text-muted mt-1">Manage your workspace plan, agent tokens, and billing history.</p>
      </div>

      {/* Active Plan Card */}
      <div className="surface p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2"><CreditCard size={15} /> Active Plan</h3>
          <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-semibold border border-emerald-300 text-emerald-700 bg-emerald-50">Active</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Plan Name</p>
            <p className="text-sm font-semibold text-ink mt-1">{activePlan.name}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Price</p>
            <p className="text-sm font-mono text-ink mt-1">{formatCurrency(activePlan.price, 'NGN')}/mo</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Renewal Date</p>
            <p className="text-sm font-mono text-ink mt-1">2026-02-15</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Status</p>
            <p className="text-sm text-emerald-700 mt-1">Active</p>
          </div>
        </div>
      </div>

      {/* Compliance Agent Wallet */}
      <div className="surface p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-soft flex items-center justify-center">
              <Coins size={18} className="text-brand" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">Compliance Agent Wallet</h3>
              <p className="text-xs text-muted mt-0.5">Service tokens for localized legal assistance</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-2xl font-bold text-ink font-mono">{tokens}</p>
              <p className="text-[11px] text-muted">Available Tokens</p>
            </div>
            <button
              onClick={() => setTokenModalOpen(true)}
              className="btn-primary text-xs flex items-center gap-1.5"
            >
              <Coins size={13} /> Buy Agent Service Token
            </button>
          </div>
        </div>
      </div>

      {/* Subscription Tiers */}
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4">Subscription Tiers</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLANS.map((p) => {
            const isCurrent = p.id === plan
            return (
              <div
                key={p.id}
                className={`surface p-6 flex flex-col ${p.highlight ? 'border-brand border-2' : ''}`}
              >
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-ink">{p.name}</h4>
                  {p.highlight && <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold border border-brand-soft bg-brand-soft text-brand mt-1.5">Popular</span>}
                </div>
                <p className="text-2xl font-bold text-ink font-mono mb-1">{formatCurrency(p.price, 'NGN')}<span className="text-xs font-normal text-muted">/mo</span></p>
                <div className="space-y-2 my-4 flex-1">
                  {p.features.map((f) => (
                    <div key={f} className="flex items-start gap-2">
                      <Check size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span className="text-xs text-neutral-600">{f}</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => handleUpgrade(p.id)}
                  disabled={isCurrent}
                  className={isCurrent ? 'btn-secondary text-xs w-full justify-center' : 'btn-primary text-xs w-full justify-center flex items-center gap-1.5'}
                >
                  {isCurrent ? 'Current Plan' : <>Upgrade <ArrowRight size={12} /></>}
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Recent Invoices */}
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-4 flex items-center gap-2"><Receipt size={15} /> Recent Invoices &amp; Filings</h3>
        <div className="surface">
          <div className="grid grid-cols-12 px-6 py-3 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
            <div className="col-span-3">Invoice ID</div>
            <div className="col-span-4">Service Type</div>
            <div className="col-span-2 text-right">Amount</div>
            <div className="col-span-2">Date</div>
            <div className="col-span-1 text-right">Status</div>
          </div>
          <div className="divide-y divide-neutral-200">
            {invoices.map((inv) => (
              <div key={inv.id} className="grid grid-cols-12 px-6 py-3 text-sm items-center">
                <div className="col-span-3 font-mono text-xs text-ink">{inv.id}</div>
                <div className="col-span-4 text-neutral-600">{inv.service}</div>
                <div className="col-span-2 text-right font-mono text-xs text-ink">{formatCurrency(inv.amount, 'NGN')}</div>
                <div className="col-span-2 font-mono text-xs text-neutral-500">{inv.date}</div>
                <div className="col-span-1 text-right">{invoiceStatusBadge(inv.status)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ServiceTokenModal
        open={tokenModalOpen}
        onClose={() => setTokenModalOpen(false)}
        onPurchase={async (count) => {
          setTokens((prev) => prev + count)
          if (companyId) {
            await tokensApi.purchase(companyId, count, count === 5 ? 60000 : 15000)
          }
        }}
      />
    </div>
  )
}
