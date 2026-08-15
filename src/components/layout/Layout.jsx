/**
 * Layout Component - Main layout wrapper
 */

import React from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import MobileNav from './MobileNav'

const Layout = ({
  children,
  nav = [],
  activeTab,
  onNavigate,
  onMenu,
  mobileOpen,
  onCloseMobile,
  company,
  user,
  profile,
  role,
  onLogout,
  onProfileClick,
  headerProps = {},
  className = '',
  ...props
}) => {
  return (
    <div className={`flex h-full ${className}`} {...props}>
      {/* Sidebar - Desktop */}
      <Sidebar
        nav={nav}
        activeTab={activeTab}
        onSelect={onNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={onCloseMobile}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <Header
          company={company}
          user={user}
          profile={profile}
          role={role}
          onMenu={onMenu}
          onLogout={onLogout}
          onProfileClick={onProfileClick}
          onNavigate={onNavigate}
          {...headerProps}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-background pb-16 md:pb-0">
          {children}
        </main>

        {/* Mobile Navigation */}
        <MobileNav
          items={nav}
          activeTab={activeTab}
          onSelect={onNavigate}
        />
      </div>
    </div>
  )
}

Layout.displayName = 'Layout'

export default Layout