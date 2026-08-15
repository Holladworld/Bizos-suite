// src/screens/VerifyEmail.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react'

export default function VerifyEmail() {
  const [status, setStatus] = useState('loading') // loading | success | error

  useEffect(() => {
    const verify = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (error) {
        setStatus('error')
        return
      }
      if (data?.session?.user?.email_confirmed_at) {
        setStatus('success')
        setTimeout(() => {
          window.location.href = '/'
        }, 3000)
      } else {
        setStatus('error')
      }
    }
    verify()
  }, [])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-brand" />
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-ink">Email Verified!</h1>
          <p className="text-muted mt-2">Redirecting to dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={32} className="text-rose-600" />
        </div>
        <h1 className="text-2xl font-bold text-ink">Verification Failed</h1>
        <p className="text-muted mt-2">Please check your email or request a new verification link.</p>
        <button onClick={() => window.location.href = '/login'} className="btn-primary mt-6">
          Back to Login
        </button>
      </div>
    </div>
  )
}