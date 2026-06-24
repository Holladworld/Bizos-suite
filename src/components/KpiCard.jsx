import { TrendingUp, TrendingDown } from 'lucide-react'
import { formatNaira } from '../lib/format'

export default function KpiCard({ label, value, delta, type }) {
  const positive = type === 'income' || type === 'profit'
  const TrendIcon = delta >= 0 ? TrendingUp : TrendingDown
  return (
    <div className="surface flex flex-col justify-between py-4 px-5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </span>
      <div className="mt-3 flex items-baseline justify-between">
        <span className="font-mono text-2xl font-semibold text-ink">
          {formatNaira(value)}
        </span>
        <span
          className={`flex items-center gap-1 text-xs font-semibold ${
            positive ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          <TrendIcon size={12} />
          {delta > 0 ? '+' : ''}{delta}% vs last
        </span>
      </div>
    </div>
  )
}
