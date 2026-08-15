/**
 * DashboardShell - Main dashboard wrapper with layout
 */

import { useState } from 'react'
import Layout from '../components/layout/Layout'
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

  // Build breadcrumbs
  const getBreadcrumbs = () => {
    const items = []
    
    const findItem = (navItems) => {
      for (const item of navItems) {
        if (item.route === activeTab) {
          return item
        }
        if (item.children) {
          const found = findItem(item.children)
          if (found) return found
        }
      }
      return null
    }

    const currentItem = findItem(nav)
    
    const buildTrail = (items, target) => {
      for (const item of items) {
        if (item.route === target) {
          return [{ label: item.label, route: item.route }]
        }
        if (item.children) {
          const childTrail = buildTrail(item.children, target)
          if (childTrail) {
            return [{ label: item.label, route: item.route }, ...childTrail]
          }
        }
      }
      return null
    }

    const trail = buildTrail(nav, activeTab)
    if (trail) {
      const last = trail[trail.length - 1]
      if (last) {
        last.route = undefined
      }
      return trail
    }
    return []
  }

  const breadcrumbs = getBreadcrumbs()

  const renderContent = () => {
    if (role === 'admin') {
      return <PlatformAdmin activeTab={activeTab} />
    } else if (role === 'staff') {
      return (
        <StaffWorkspace 
          activeTab={activeTab} 
          currency={prefs.currency} 
          dateFormat={prefs.dateFormat} 
        />
      )
    } else {
      return (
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
      )
    }
  }

  return (
    <Layout
      nav={nav}
      activeTab={activeTab}
      onNavigate={handleSelect}
      onMenu={() => setMobileOpen(true)}
      mobileOpen={mobileOpen}
      onCloseMobile={() => setMobileOpen(false)}
      company={company}
      user={user}
      profile={authProfile}
      role={role}
      onLogout={onLogout}
      onProfileClick={onProfileClick}
      headerProps={{
        breadcrumbs: breadcrumbs,
        showSearch: true,
        onBack: showBack ? () => handleSelect(defaultTab) : null,
      }}
    >
      {renderContent()}
    </Layout>
  )
}