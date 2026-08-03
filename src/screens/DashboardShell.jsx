import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import AdminDashboard from './AdminDashboard'
import StaffWorkspace from './StaffWorkspace'
import PlatformAdmin from './PlatformAdmin'

const DEFAULT_PREFS = { country: 'Nigeria', currency: 'NGN', dateFormat: 'DD/MM/YYYY', timezone: 'Africa/Lagos (WAT)' }

export default function DashboardShell({
  nav,
  company,
  user,
  authProfile,
  role,
  profile,
  profileComplete,
  isPremium,
  onSaveProfile,
  onUpgrade,
  country,
  prefs = DEFAULT_PREFS,
  onSavePrefs,
  onAgentRequest,
  demoMode = false,
  onLogout,
  onProfileClick,
  initialTab,
}) {
  const defaultTab = role === 'staff' ? 'ledger' : role === 'admin' ? 'overview' : 'dashboard'
  const [activeTab, setActiveTab] = useState(initialTab || defaultTab)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSelect = (route) => {
    setActiveTab(route)
    setMobileOpen(false)
  }

  const showBack = activeTab !== defaultTab

  return (
    <div className="h-full flex">
      <Sidebar
        nav={nav}
        activeTab={activeTab}
        onSelect={handleSelect}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          company={company}
          user={user}
          profile={authProfile}
          role={role}
          onMenu={() => setMobileOpen(true)}
          onBack={showBack ? () => handleSelect(defaultTab) : null}
          onLogout={onLogout}
          onProfileClick={onProfileClick}
          onNavigate={handleSelect}
        />
        <main className="flex-1 overflow-y-auto bg-neutral-50 pt-2 sm:pt-0">
          {role === 'admin' ? (
            <PlatformAdmin activeTab={activeTab} />
          ) : role === 'staff' ? (
            <StaffWorkspace activeTab={activeTab} currency={prefs.currency} dateFormat={prefs.dateFormat} />
          ) : (
            <AdminDashboard
              activeTab={activeTab}
              onNavigate={handleSelect}
              profileComplete={profileComplete}
              profile={profile}
              isPremium={isPremium}
              onSaveProfile={onSaveProfile}
              onUpgrade={onUpgrade}
              country={prefs.country || country}
              currency={prefs.currency}
              dateFormat={prefs.dateFormat}
              onAgentRequest={onAgentRequest}
              companyName={company}
              demoMode={demoMode}
              prefs={prefs}
              onSavePrefs={onSavePrefs}
            />
          )}
        </main>
      </div>
    </div>
  )
}
