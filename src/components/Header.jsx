import { Menu, User, Building2, LayoutDashboard } from 'lucide-react'

export default function Header({ company, user, onMenu, showPlatformToggle, systemView, onToggleSystemView }) {
  return (
    <header className="h-14 shrink-0 bg-surface border-b border-neutral-200 flex items-center justify-between px-5">
      <div className="flex items-center gap-2">
        <button
          onClick={onMenu}
          className="md:hidden text-brand p-1 -ml-1 focus:outline-none focus:ring-2 focus:ring-brand"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <span className="font-bold text-ink tracking-tight hidden sm:inline">Bizos Suite</span>

        {showPlatformToggle && (
          <div className="flex border border-neutral-200 ml-3 hidden sm:flex">
            <button
              onClick={() => onToggleSystemView?.('company')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold transition-colors ${
                systemView === 'company' ? 'bg-brand text-white' : 'text-neutral-500 hover:text-ink'
              }`}
            >
              <Building2 size={13} /> Company Workspace
            </button>
            <button
              onClick={() => onToggleSystemView?.('platform')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold transition-colors ${
                systemView === 'platform' ? 'bg-brand text-white' : 'text-neutral-500 hover:text-ink'
              }`}
            >
              <LayoutDashboard size={13} /> Bizos Platform
            </button>
          </div>
        )}
      </div>
      <div className="flex items-center gap-5">
        {company && systemView !== 'platform' && <span className="text-sm font-medium text-ink">{company}</span>}
        <div className="flex items-center gap-2 px-3 py-1.5 border border-neutral-200 bg-neutral-50">
          <span className="w-7 h-7 bg-brand flex items-center justify-center text-white text-xs font-bold">
            {user?.name?.charAt(0) || 'U'}
          </span>
          <span className="flex items-center gap-1 text-sm text-ink">
            <User size={14} className="text-neutral-400" />
            {user.name}
          </span>
        </div>
      </div>
    </header>
  )
}
