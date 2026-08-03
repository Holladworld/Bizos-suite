import { Menu, User, ArrowLeft, LogOut } from 'lucide-react'
import NotificationsCenter from './NotificationsCenter'

export default function Header({ company, user, profile, role, onMenu, onBack, onLogout, onProfileClick, onNavigate }) {
  const roleLabel = role === 'admin'
    ? 'Platform Admin'
    : role === 'staff'
      ? 'Staff'
      : 'Founder'

  const displayName = profile?.full_name || user?.name || user?.email?.split('@')[0] || 'User'
  const initial = (profile?.full_name || user?.name || user?.email || 'U').charAt(0).toUpperCase()

  return (
    <header className="h-14 shrink-0 bg-surface border-b border-neutral-200 flex items-center justify-between px-5">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenu}
          className="md:hidden text-brand p-1 -ml-1 focus:outline-none focus:ring-2 focus:ring-brand"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-ink transition-colors"
            aria-label="Back"
          >
            <ArrowLeft size={16} /> Back
          </button>
        )}
        <span className="font-bold text-ink tracking-tight hidden sm:inline">Bizos Suite</span>
      </div>
      <div className="flex items-center gap-3 sm:gap-5">
        {company && <span className="text-sm font-medium text-ink hidden sm:inline">{company}</span>}
        <NotificationsCenter onNavigate={onNavigate} />
        <div className="flex items-center gap-2">
          <button
            onClick={onProfileClick}
            className="flex items-center gap-2 px-3 py-1.5 border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Go to profile"
          >
            <span className="w-7 h-7 bg-brand flex items-center justify-center text-white text-xs font-bold">
              {initial}
            </span>
            <span className="flex items-center gap-1 text-sm text-ink">
              <User size={14} className="text-neutral-400" />
              {displayName}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-brand border border-brand-soft bg-brand-soft px-1.5 py-0.5">
              {roleLabel}
            </span>
          </button>
          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center gap-1 text-sm text-neutral-500 hover:text-rose-600 transition-colors px-2 py-1.5"
              aria-label="Logout"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
