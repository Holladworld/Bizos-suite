import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

function parseHashParams() {
  const hash = window.location.hash?.replace(/^#/, '') || ''
  return new URLSearchParams(hash)
}

export default function PasswordRecovery({ onBackToSignIn }) {
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const recoveryType = useMemo(() => parseHashParams().get('type'), [])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      setError(null)
      try {
        const params = parseHashParams()
        const hashError = params.get('error_description') || params.get('error')
        if (hashError) throw new Error(decodeURIComponent(hashError))

        const accessToken = params.get('access_token')
        const refreshToken = params.get('refresh_token')

        const { data: { session } } = await supabase.auth.getSession()
        if (!session && accessToken && refreshToken) {
          const { error: setSessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (setSessionError) throw setSessionError
        }

        const { data: { session: latestSession } } = await supabase.auth.getSession()
        if (!latestSession) throw new Error('Recovery link is invalid or expired. Please request a new reset link.')
        setReady(true)
      } catch (err) {
        setError(err?.message || 'Unable to verify recovery link.')
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  const onSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setMessage('')
    if (!password || !confirmPassword) {
      setError('Please enter and confirm your new password.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setUpdating(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setUpdating(false)
    if (updateError) {
      setError(updateError.message || 'Could not update password.')
      return
    }
    setMessage('Password updated successfully. You can now sign in.')
  }

  return (
    <div className="min-h-full flex items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-[440px] bg-surface border border-neutral-200 p-7 space-y-5">
        <h1 className="text-lg font-semibold text-ink flex items-center gap-2">
          <KeyRound size={18} /> Reset your password
        </h1>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 size={15} className="animate-spin" /> Verifying your recovery link...
          </div>
        ) : !ready ? (
          <>
            <div className="flex items-start gap-2 text-xs text-rose-600 border border-rose-200 bg-rose-50 px-3 py-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" /> {error || 'Recovery link is invalid.'}
            </div>
            <button onClick={onBackToSignIn} className="btn-primary w-full">Back to sign in</button>
          </>
        ) : (
          <>
            {recoveryType === 'recovery' && (
              <p className="text-xs text-muted">Enter a new password for your account.</p>
            )}
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label htmlFor="newPassword" className="label-above">New Password</label>
                <div className="relative">
                  <input
                    id="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    className="input-flat pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="confirmPassword" className="label-above">Confirm Password</label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="input-flat"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              {error && (
                <div className="flex items-start gap-2 text-xs text-rose-600 border border-rose-200 bg-rose-50 px-3 py-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" /> {error}
                </div>
              )}
              {message && (
                <div className="flex items-start gap-2 text-xs text-emerald-700 border border-emerald-200 bg-emerald-50 px-3 py-2">
                  <CheckCircle2 size={14} className="shrink-0 mt-0.5" /> {message}
                </div>
              )}
              <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2" disabled={updating}>
                {updating ? <Loader2 size={15} className="animate-spin" /> : null}
                {updating ? 'Updating password...' : 'Update password'}
              </button>
            </form>
            <button onClick={onBackToSignIn} className="link-secondary w-full text-center">Back to sign in</button>
          </>
        )}
      </div>
    </div>
  )
}
