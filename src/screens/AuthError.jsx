import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, Mail, RefreshCw } from 'lucide-react'

export default function AuthError({ onBack }) {
  const [error, setError] = useState('')

  useEffect(() => {
    // Parse error from URL
    const params = new URLSearchParams(window.location.search)
    const errorMsg = params.get('error_description') || params.get('error') || 'Authentication failed'
    setError(decodeURIComponent(errorMsg))
    
    // Clean URL after 2 seconds
    setTimeout(() => {
      window.history.replaceState({}, '', window.location.pathname)
    }, 2000)
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <div className="bg-white border border-neutral-200 rounded-2xl p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={28} className="text-rose-600" />
        </div>
        <h2 className="text-xl font-bold text-ink mb-2">Sign-in Issue</h2>
        <p className="text-sm text-muted mb-6">
          {error.includes('provider') 
            ? 'Google sign-in is not yet configured. Please use email sign-in instead.'
            : error || 'Something went wrong during sign-in.'
          }
        </p>
        <div className="space-y-3">
          <button onClick={() => window.location.href = '/'} className="btn-primary w-full flex items-center justify-center gap-2">
            <Mail size={16} /> Use Email Sign-in
          </button>
          <button onClick={() => window.location.reload()} className="btn-secondary w-full flex items-center justify-center gap-2">
            <RefreshCw size={16} /> Try Again
          </button>
        </div>
      </div>
    </div>
  )
}