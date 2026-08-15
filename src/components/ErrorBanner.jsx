import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function ErrorBanner({ message, onRetry }) {
  return (
    <div className="border border-rose-200 bg-rose-50 px-5 py-4 flex items-center justify-between gap-4 animate-fade-in">
      <div className="flex items-center gap-3">
        <AlertTriangle size={18} className="text-rose-600 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-rose-800">System Exception Intercepted</p>
          <p className="text-xs text-rose-600 mt-0.5">{message || 'Failed to sync active data node stream.'}</p>
        </div>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors shrink-0"
        >
          <RefreshCw size={13} /> Retry Connection
        </button>
      )}
    </div>
  )
}
