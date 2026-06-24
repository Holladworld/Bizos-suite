import { useState, useEffect } from 'react'
import DevToggle from './components/DevToggle'
import Login from './screens/Login'
import DashboardShell from './screens/DashboardShell'
import OnboardingWizard from './components/OnboardingWizard'
import UpgradeModal from './components/UpgradeModal'
import { LedgerProvider } from './lib/LedgerContext'
import { ToastProvider } from './lib/ToastContext'
import { AuthProvider } from './context/AuthContext'
import { COMPANY_NAV, STAFF_NAV, PLATFORM_NAV } from './data/nav'
import { companyName as defaultCompany, adminUser, staffUser } from './data/seed'
import Discover from './screens/Discover'
import PublicCompanyProfile from './screens/PublicCompanyProfile'

const isProfileComplete = (profile) => {
  if (!profile) return false
  const { kyc, business } = profile
  return Boolean(
    kyc?.fullName && kyc?.idType && kyc?.phone && kyc?.address &&
      business?.businessName && business?.country && business?.corporateAddress && business?.industry,
  )
}

const DEFAULT_PREFS = { country: 'Nigeria', currency: 'NGN', dateFormat: 'DD/MM/YYYY', timezone: 'Africa/Lagos (WAT)' }

export default function App() {
  const [view, setView] = useState('login')
  const [company, setCompany] = useState(defaultCompany)
  const [admin, setAdmin] = useState(adminUser)
  const [profile, setProfile] = useState(null)
  const [isPremium, setIsPremium] = useState(false)
  const [showWizard, setShowWizard] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [prefs, setPrefs] = useState(DEFAULT_PREFS)
  const [agentRequests, setAgentRequests] = useState([])
  const [publicSlug, setPublicSlug] = useState(null)

  useEffect(() => {
    const path = window.location.pathname
    const match = path.match(/^\/company\/([a-z0-9-]+)/i)
    if (match) setPublicSlug(match[1])
  }, [])

  const profileComplete = isProfileComplete(profile)
  const country = prefs.country || profile?.business?.country || 'Nigeria'

  const handleOnboarded = ({ company: companyName, founderEmail, country: signupCountry, currency: signupCurrency }) => {
    const derivedName = founderEmail ? founderEmail.split('@')[0].replace(/[._-]/g, ' ') : 'Founder'
    const name = derivedName.charAt(0).toUpperCase() + derivedName.slice(1)
    setCompany(companyName)
    setAdmin({ name, role: 'Super Admin' })
    if (signupCountry) {
      setPrefs((p) => ({ ...p, country: signupCountry, currency: signupCurrency || p.currency }))
    }
    setView('admin')
    setShowWizard(true)
  }

  const handleSaveProfile = (data) => setProfile(data)
  const handleUpgrade = () => { setIsPremium(true); setShowUpgrade(false) }
  const handleUpgradeRequest = () => setShowUpgrade(true)
  const handleSavePrefs = (newPrefs) => setPrefs(newPrefs)
  const handleAgentRequest = (payload) => {
    setAgentRequests((prev) => [...prev, { ...payload, id: `AG-${String(prev.length + 22).padStart(3, '0')}`, date: new Date().toISOString().slice(0, 10), status: 'Open' }])
  }

  return (
    <div className="min-h-full flex flex-col">
      <ToastProvider>
      <AuthProvider>
      <DevToggle activeView={view} onToggle={setView} />
      <div className="pt-9 flex-1">
        <LedgerProvider>
          {view === 'login' && <Login onOnboarded={handleOnboarded} />}
          {view === 'admin' && (
            <DashboardShell
              nav={COMPANY_NAV}
              platformNav={PLATFORM_NAV}
              company={company}
              user={admin}
              role="admin"
              profile={profile}
              profileComplete={profileComplete}
              isPremium={isPremium}
              onSaveProfile={handleSaveProfile}
              onUpgrade={handleUpgradeRequest}
              country={country}
              prefs={prefs}
              onSavePrefs={handleSavePrefs}
              onAgentRequest={handleAgentRequest}
              isPlatformAdmin
            />
          )}
          {view === 'staff' && (
            <DashboardShell
              nav={STAFF_NAV}
              company={null}
              user={staffUser}
              role="staff"
              prefs={prefs}
            />
          )}
          {view === 'platform' && (
            <DashboardShell
              nav={COMPANY_NAV}
              platformNav={PLATFORM_NAV}
              company={company}
              user={admin}
              role="admin"
              country={country}
              prefs={prefs}
              isPlatformAdmin
              initialSystemView="platform"
            />
          )}
          {view === 'discover' && (
            <Discover onAccessRequest={handleAgentRequest} />
          )}
          {publicSlug && (
            <PublicCompanyProfile slug={publicSlug} />
          )}
        </LedgerProvider>
      </div>

      <OnboardingWizard
        open={showWizard}
        onClose={() => setShowWizard(false)}
        onSave={(data) => {
          setProfile({
            kyc: { fullName: data.fullName, idType: data.idType, phone: data.phone, address: data.address },
            business: { businessName: data.businessName, country: data.country, corporateAddress: data.corporateAddress, industry: data.industry },
            directors: [],
          })
          setShowWizard(false)
        }}
      />

      <UpgradeModal
        open={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        onUpgrade={handleUpgrade}
      />
      </AuthProvider>
      </ToastProvider>
    </div>
  )
}
