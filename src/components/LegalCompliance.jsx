import { Check, AlertTriangle } from 'lucide-react'

export default function LegalCompliance({ items }) {
  return (
    <div className="surface p-5">
      <h3 className="text-sm font-semibold text-ink mb-4">Legal Compliance Summary</h3>
      <ul className="space-y-2.5">
        {items.map((i) => (
          <li key={i.id} className="flex items-start gap-2 text-sm">
            {i.status === 'ok' ? (
              <Check size={15} className="text-emerald-600 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle size={15} className="text-amber-600 mt-0.5 shrink-0" />
            )}
            <span className="text-ink">
              <span className="font-medium">{i.label}</span>
              {i.value && (
                <span className={`font-mono ml-2 text-xs ${i.status === 'warn' ? 'text-amber-700' : 'text-muted'}`}>
                  {i.value}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
