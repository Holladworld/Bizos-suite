import { Menu, User, ArrowLeft } from 'lucide-react'

export default function Header({ company, user, profile, role, onMenu, onBack }) {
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
      <div className="flex items-center gap-5">
        {company && <span className="text-sm font-medium text-ink hidden sm:inline">{company}</span>}
        <div className="flex items-center gap-2 px-3 py-1.5 border border-neutral-200 bg-neutral-50">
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
        </div>
      </div>
    </header>
  )
}
