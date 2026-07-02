import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import AdminDashboard from './AdminDashboard'
import StaffWorkspace from './StaffWorkspace'
import PlatformAdmin from './PlatformAdmin'
import Preferences from './Preferences'

const DEFAULT_PREFS = { country: 'Nigeria', currency: 'NGN', dateFormat: 'DD/MM/YYYY', timezone: 'Africa/Lagos (WAT)' }

export default function DashboardShell({
  nav,
  company,
  user,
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
  isPlatformAdmin,
  platformNav,
  initialSystemView,
}) {
  const [activeTab, setActiveTab] = useState(role === 'staff' ? 'ledger' : 'dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [systemView, setSystemView] = useState(initialSystemView || 'company')

  const handleSelect = (route) => {
    setActiveTab(route)
    setMobileOpen(false)
  }

  const showPlatformToggle = isPlatformAdmin && role === 'admin'
  const effectiveNav = isPlatformAdmin && systemView === 'platform' ? platformNav : nav

  return (
    <div className="h-full flex">
      <Sidebar
        nav={effectiveNav}
        activeTab={activeTab}
        onSelect={handleSelect}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          company={role === 'admin' ? company : null}
          user={user}
          onMenu={() => setMobileOpen(true)}
          showPlatformToggle={showPlatformToggle}
          systemView={systemView}
          onToggleSystemView={setSystemView}
        />
        <main className="flex-1 overflow-y-auto bg-neutral-50">
          {isPlatformAdmin && systemView === 'platform' ? (
            <PlatformAdmin activeTab={activeTab === 'dashboard' ? 'overview' : activeTab} />
          ) : role === 'admin' ? (
            activeTab === 'preferences' ? (
              <Preferences prefs={prefs} onSave={onSavePrefs} />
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
              />
            )
          ) : (
            <StaffWorkspace
              activeTab={activeTab}
              currency={prefs.currency}
              dateFormat={prefs.dateFormat}
            />
          )}
        </main>
      </div>
    </div>
  )
}
