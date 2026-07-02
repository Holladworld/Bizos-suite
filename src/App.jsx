import { useState, useEffect } from 'react'
import DevToggle from './components/DevToggle'
import Login from './screens/Login'
import DashboardShell from './screens/DashboardShell'
import OnboardingWizard from './components/OnboardingWizard'
import UpgradeModal from './components/UpgradeModal'
import { LedgerProvider } from './lib/LedgerContext'
import { ToastProvider } from './lib/ToastContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { COMPANY_NAV, STAFF_NAV, PLATFORM_NAV } from './data/nav'
import { companyName as defaultCompany, adminUser, staffUser } from './data/seed'
import { supabase } from './lib/supabase'
import { profilesApi, companiesApi } from './lib/api'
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

function AppInner() {
  const { user, profile, company: authCompany, role, onboardingComplete, refreshProfile } = useAuth()
  const [view, setView] = useState('login')
  const [company, setCompany] = useState(defaultCompany)
  const [admin, setAdmin] = useState(adminUser)
  const [profileData, setProfileData] = useState(null)
  const [isPremium, setIsPremium] = useState(false)
  const [showWizard, setShowWizard] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [prefs, setPrefs] = useState(DEFAULT_PREFS)
  const [agentRequests, setAgentRequests] = useState([])
  const [publicSlug, setPublicSlug] = useState(null)
  const [demoMode, setDemoMode] = useState(false)

  useEffect(() => {
    const path = window.location.pathname
    if (path === '/demo') {
      setDemoMode(true)
      setView('admin')
      return
    }
    const match = path.match(/^\/company\/([a-z0-9-]+)/i)
    if (match) setPublicSlug(match[1])
  }, [])

  // When auth state changes, route based on role and onboarding status
  useEffect(() => {
    if (!user) { setView('login'); return }
    if (onboardingComplete) {
      setView(role === 'admin' ? 'platform' : role === 'staff' ? 'staff' : 'admin')
      setShowWizard(false)
    } else if (profile && !onboardingComplete) {
      // First-time user who hasn't completed onboarding
      setView('admin')
      setShowWizard(true)
    }
  }, [user, profile, role, onboardingComplete])

  const profileComplete = isProfileComplete(profileData)
  const country = prefs.country || authCompany?.country || 'Nigeria'

  const handleOnboarded = ({ company: companyName, founderEmail, country: signupCountry, currency: signupCurrency, role: signupRole, companyId, onboardingComplete: obComplete }) => {
    const derivedName = founderEmail ? founderEmail.split('@')[0].replace(/[._-]/g, ' ') : 'Founder'
    const name = derivedName.charAt(0).toUpperCase() + derivedName.slice(1)
    setCompany(companyName || derivedName + ' Business')
    setAdmin({ name, role: 'Super Admin' })
    if (signupCountry) {
      setPrefs((p) => ({ ...p, country: signupCountry, currency: signupCurrency || p.currency }))
    }
    if (!obComplete) {
      setView('admin')
      setShowWizard(true)
    } else {
      setView(signupRole === 'admin' ? 'platform' : 'admin')
    }
  }

  const handleSaveOnboarding = async (data) => {
    if (!user?.id) return
    try {
      // Save to profiles table
      await profilesApi.update(user.id, {
        full_name: data.fullName,
        id_type: data.idType,
        phone: data.phone,
        home_address: data.address,
        onboarding_complete: true,
      })
      // Save to companies table
      if (authCompany?.id) {
        await companiesApi.update(authCompany.id, {
          name: data.businessName,
          country: data.country,
          corporate_address: data.corporateAddress,
          industry: data.industry,
        })
      }
      setProfileData({
        kyc: { fullName: data.fullName, idType: data.idType, phone: data.phone, address: data.address },
        business: { businessName: data.businessName, country: data.country, corporateAddress: data.corporateAddress, industry: data.industry },
        directors: [],
      })
      setShowWizard(false)
      setView('admin')
      refreshProfile?.()
    } catch (err) {
      console.error('Failed to save onboarding:', err)
    }
  }

  const handleSaveProfile = (data) => setProfileData(data)
  const handleUpgrade = () => { setIsPremium(true); setShowUpgrade(false) }
  const handleUpgradeRequest = () => setShowUpgrade(true)
  const handleSavePrefs = (newPrefs) => setPrefs(newPrefs)
  const handleAgentRequest = (payload) => {
    setAgentRequests((prev) => [...prev, { ...payload, id: `AG-${String(prev.length + 22).padStart(3, '0')}`, date: new Date().toISOString().slice(0, 10), status: 'Open' }])
  }

  return (
    <div className="min-h-full flex flex-col">
      <DevToggle activeView={view} onToggle={setView} onDemo={() => { setDemoMode(true); setView('admin') }} />
      <div className="pt-9 flex-1">
        <LedgerProvider demoMode={demoMode}>
          {view === 'login' && <Login onOnboarded={handleOnboarded} />}
          {view === 'admin' && (
            <DashboardShell
              nav={COMPANY_NAV}
              platformNav={PLATFORM_NAV}
              company={authCompany?.name || company}
              user={admin}
              role="admin"
              profile={profileData}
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
              company={authCompany?.name || company}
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
        onSave={handleSaveOnboarding}
      />

      <UpgradeModal
        open={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        onUpgrade={handleUpgrade}
      />
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </ToastProvider>
  )
}
