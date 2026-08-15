/**
 * Header Component - Enhanced with breadcrumbs, company switcher, search
 */

import { Menu, User, LogOut, Search } from 'lucide-react'
import NotificationsCenter from '../NotificationsCenter'
import Breadcrumbs from './Breadcrumbs'
import { useState } from 'react'

export default function Header({
  company,
  user,
  profile,
  role,
  onMenu,
  onBack,
  onLogout,
  onProfileClick,
  onNavigate,
  breadcrumbs = [],
  showSearch = false,
}) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const roleLabel = role === 'admin'
    ? 'Platform Admin'
    : role === 'investor'
    ? 'Investor'
    : role === 'staff'
    ? 'Staff'
    : 'Founder'

  const displayName = profile?.full_name || user?.name || user?.email?.split('@')[0] || 'User'
  const initial = (profile?.full_name || user?.name || user?.email || 'U').charAt(0).toUpperCase()

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      onNavigate?.('search', { query: searchQuery })
      setSearchQuery('')
      setSearchOpen(false)
    }
  }

  return (
    <header className="h-14 shrink-0 bg-surface border-b border-neutral-200 flex items-center justify-between px-4 md:px-6">
      <div className="flex items-center gap-3 min-w-0">
        {/* Menu button - mobile */}
        <button
          onClick={onMenu}
          className="md:hidden text-brand p-1 -ml-1 focus:outline-none focus:ring-2 focus:ring-brand"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>

        {/* Logo - mobile only */}
        <span className="font-bold text-ink tracking-tight md:hidden">
          Bizos Suite
        </span>

        {/* Back button */}
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-sm text-muted hover:text-ink transition-colors"
            aria-label="Back"
          >
            <span className="text-lg">←</span>
            <span className="hidden sm:inline">Back</span>
          </button>
        )}

        {/* ✅ FIXED: Breadcrumbs - desktop */}
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="hidden md:block">
            <Breadcrumbs
              items={breadcrumbs}
              onNavigate={onNavigate}
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {/* Company name - desktop */}
        {company && (
          <span className="text-sm font-medium text-ink hidden md:inline-block truncate max-w-[120px] lg:max-w-[200px]">
            {company}
          </span>
        )}

        {/* Search */}
        {showSearch && (
          <div className="relative hidden lg:block">
            <form onSubmit={handleSearch}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-48 pl-8 pr-3 py-1.5 text-sm bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:border-brand transition-colors"
              />
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            </form>
          </div>
        )}

        {/* Search toggle - mobile */}
        {showSearch && (
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="lg:hidden p-1.5 text-neutral-400 hover:text-ink"
            aria-label="Search"
          >
            <Search size={18} />
          </button>
        )}

        {/* Notifications */}
        <NotificationsCenter onNavigate={onNavigate} />

        {/* User profile */}
        <div className="flex items-center gap-2">
          <button
            onClick={onProfileClick}
            className="flex items-center gap-2 px-2.5 py-1.5 border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 transition-colors rounded-lg"
            aria-label="Go to profile"
          >
            <span className="w-7 h-7 bg-brand rounded-full flex items-center justify-center text-white text-xs font-bold">
              {initial}
            </span>
            <span className="hidden sm:inline text-sm text-ink font-medium">
              {displayName}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-brand border border-brand-soft bg-brand-soft px-1.5 py-0.5 rounded">
              {roleLabel}
            </span>
          </button>

          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center gap-1 text-sm text-muted hover:text-error transition-colors px-2 py-1.5"
              aria-label="Logout"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile search overlay */}
      {searchOpen && showSearch && (
        <div className="absolute top-14 left-0 right-0 bg-surface border-b border-neutral-200 p-4 animate-fade-in lg:hidden">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for documents, companies..."
              className="flex-1 px-4 py-2.5 border border-neutral-200 rounded-lg focus:outline-none focus:border-brand"
              autoFocus
            />
            <button type="submit" className="btn-primary text-sm px-4 py-2.5">
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="px-3 py-2.5 text-sm text-muted hover:text-ink"
            >
              Cancel
            </button>
          </form>
        </div>
      )}
    </header>
  )
}

// import { Menu, User, LogOut } from 'lucide-react'
// import NotificationsCenter from './NotificationsCenter'

// export default function Header({
//   company,
//   user,
//   profile,
//   role,
//   onMenu,
//   onBack,
//   onLogout,
//   onProfileClick,
//   onNavigate,
// }) {
//   const roleLabel =
//     role === 'admin'
//       ? 'Platform Admin'
//       : role === 'investor'
//       ? 'Investor'
//       : role === 'staff'
//       ? 'Staff'
//       : 'Founder'

//   return (
//     <header className="h-14 shrink-0 bg-surface border-b border-neutral-200 flex items-center justify-between px-5">
//       <div className="flex items-center gap-3">
//         <button
//           onClick={onMenu}
//           className="md:hidden text-brand p-1 -ml-1 focus:outline-none focus:ring-2 focus:ring-brand"
//           aria-label="Open navigation"
//         >
//           <Menu size={20} />
//         </button>
//         <span className="font-bold text-ink tracking-tight hidden sm:inline">
//           Bizos Suite
//         </span>
//       </div>

//       <div className="flex items-center gap-3 sm:gap-5">
//         {company && (
//           <span className="text-sm font-medium text-ink hidden sm:inline">
//             {company}
//           </span>
//         )}

//         <NotificationsCenter onNavigate={onNavigate} />

//         <div className="flex items-center gap-2">
//           {/* Profile Trigger: Icon + Role Badge only */}
//           <button
//             onClick={onProfileClick}
//             className="flex items-center gap-2 px-3 py-1.5 border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 transition-colors cursor-pointer"
//             aria-label="Go to profile"
//           >
//             <User size={16} className="text-neutral-700" />
//             <span className="text-[10px] font-semibold uppercase tracking-wide text-brand border border-brand-soft bg-brand-soft px-2 py-0.5">
//               {roleLabel}
//             </span>
//           </button>

//           {onLogout && (
//             <button
//               onClick={onLogout}
//               className="flex items-center gap-1 text-sm text-neutral-500 hover:text-rose-600 transition-colors px-2 py-1.5"
//               aria-label="Logout"
//             >
//               <LogOut size={16} />
//               <span className="hidden sm:inline">Logout</span>
//             </button>
//           )}
//         </div>
//       </div>
//     </header>
//   )
// }