import { useState } from 'react'
import { Building2 } from 'lucide-react'
import { COUNTRIES, getDefaultCurrency } from '../lib/localization'

export default function Login({ onOnboarded }) {
  const [tab, setTab] = useState('signin')

  // sign-in fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // create-account fields
  const [company, setCompany] = useState('')
  const [founderEmail, setFounderEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [country, setCountry] = useState('Nigeria')

  const signIn = (e) => {
    e.preventDefault()
  }

  const createAccount = (e) => {
    e.preventDefault()
    if (!company || !founderEmail || !regPassword) return
    const defaultCurrency = getDefaultCurrency(country).code
    onOnboarded?.({ company, founderEmail, country, currency: defaultCurrency })
  }

  return (
    <div className="min-h-full flex items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-[440px]">
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 bg-brand flex items-center justify-center mb-4">
            <Building2 className="text-white" size={26} />
          </div>
          <h1 className="text-[26px] font-bold text-ink">Bizos Suite</h1>
          <p className="text-sm text-muted mt-1">Enterprise Finance & Governance</p>
        </div>

        <div className="bg-surface border border-neutral-200">
          {/* Tabs */}
          <div className="flex border-b border-neutral-200">
            <button
              onClick={() => setTab('signin')}
              className={`tab-btn relative ${
                tab === 'signin' ? 'tab-btn-active' : 'tab-btn-inactive'
              }`}
            >
              Sign In
              {tab === 'signin' && (
                <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-brand" />
              )}
            </button>
            <button
              onClick={() => setTab('signup')}
              className={`tab-btn relative ${
                tab === 'signup' ? 'tab-btn-active' : 'tab-btn-inactive'
              }`}
            >
              Create Account
              {tab === 'signup' && (
                <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-brand" />
              )}
            </button>
          </div>

          <div className="p-7">
            {tab === 'signin' ? (
              <form onSubmit={signIn} className="space-y-5">
                <h2 className="text-base font-semibold text-ink">Welcome back</h2>
                <div>
                  <label htmlFor="email" className="label-above">Email</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="input-flat"
                    autoComplete="email"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="label-above">Password</label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-flat"
                    autoComplete="current-password"
                  />
                </div>
                <div className="flex justify-end">
                  <button type="button" className="link-secondary">Forgot password?</button>
                </div>
                <button type="submit" className="btn-primary w-full">Sign In</button>
              </form>
            ) : (
              <form onSubmit={createAccount} className="space-y-5">
                <h2 className="text-base font-semibold text-ink">Onboard your company</h2>
                <div>
                  <label htmlFor="company" className="label-above">Company Name</label>
                  <input
                    id="company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Innovations Ltd"
                    className="input-flat"
                  />
                </div>
                <div>
                  <label htmlFor="founderEmail" className="label-above">Founder Email</label>
                  <input
                    id="founderEmail"
                    type="email"
                    value={founderEmail}
                    onChange={(e) => setFounderEmail(e.target.value)}
                    placeholder="founder@company.com"
                    className="input-flat"
                  />
                </div>
                <div>
                  <label htmlFor="regPassword" className="label-above">Password</label>
                  <input
                    id="regPassword"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-flat"
                  />
                </div>
                <div>
                  <label htmlFor="country" className="label-above">Country</label>
                  <select
                    id="country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="input-flat"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn-primary w-full">Create Account</button>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-sm text-muted mt-6">
          {tab === 'signin' ? (
            <>Need an account? <button onClick={() => setTab('signup')} className="link-secondary">Create one</button></>
          ) : (
            <>Already registered? <button onClick={() => setTab('signin')} className="link-secondary">Sign in</button></>
          )}
        </p>
      </div>
    </div>
  )
}
