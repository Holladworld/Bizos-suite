import { TrendingUp } from 'lucide-react'
import { complianceBreakdown } from '../data/seed'

function band(score) {
  if (score <= 40) return { label: 'High Risk', cls: 'text-rose-700 bg-rose-50 border-rose-200', bar: 'bg-rose-500' }
  if (score <= 69) return { label: 'Developing', cls: 'text-amber-700 bg-amber-50 border-amber-200', bar: 'bg-amber-500' }
  return { label: 'Venture Grade', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', bar: 'bg-emerald-500' }
}

export default function ComplianceSnapshot() {
  const { score, tiers } = complianceBreakdown
  const b = band(score)

  return (
    <div className="surface p-6">
      <div className="flex items-center gap-2 mb-5">
        <TrendingUp size={16} className="text-brand" />
        <h2 className="text-sm font-semibold text-ink">Compliance Status Snapshot</h2>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20">
            <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#E5E7EB" strokeWidth="3" />
              <circle
                cx="18"
                cy="18"
                r="15.9"
                fill="none"
                stroke="#5D2A86"
                strokeWidth="3"
                strokeDasharray={`${score} 100`}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-ink">
              {score}%
            </span>
          </div>
          <div>
            <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold border ${b.cls}`}>
              {b.label}
            </span>
            <p className="text-xs text-muted mt-1.5">Investor-Readiness Score</p>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {tiers.map((tier) => (
            <div key={tier.id}>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
                  {tier.label}
                </span>
                <span className="font-mono text-xs text-ink">{tier.pct}%</span>
              </div>
              <div className="h-1.5 bg-neutral-200">
                <div className="h-full bg-brand transition-all duration-300" style={{ width: `${tier.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted mt-5">
        Foundation {tiers[0].pct}% · Operational {tiers[1].pct}% · Institutional {tiers[2].pct}%
      </p>
    </div>
  )
}
