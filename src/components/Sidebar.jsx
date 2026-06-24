import { useState } from 'react'
import { X } from 'lucide-react'

function SidebarContent({ nav, activeTab, onSelect }) {
  const [openSections, setOpenSections] = useState(() =>
    nav.filter((n) => n.children).map((n) => n.id),
  )

  const toggleSection = (id) =>
    setOpenSections((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))

  const isRouteActive = (route) => activeTab === route

  return (
    <nav className="flex-1 py-4 overflow-y-auto">
      {nav.map((item) => {
        const leafActive = !item.children && isRouteActive(item.route)
        return (
          <div key={item.id} className="mb-1">
            <button
              onClick={() => (item.children ? toggleSection(item.id) : onSelect(item.route))}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-sm transition-colors ${
                leafActive ? 'relative text-brand font-semibold' : 'text-ink hover:bg-neutral-100'
              }`}
            >
              {leafActive && (
                <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-brand" aria-hidden />
              )}
              <span className="flex items-center gap-3">
                {item.icon && (
                  <item.icon size={16} className={leafActive ? 'text-brand' : 'text-neutral-400'} />
                )}
                {item.label}
              </span>
            </button>
            {item.children && openSections.includes(item.id) && (
              <div className="pl-14 pr-5 pt-1">
                {item.children.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onSelect(c.route)}
                    className={`block w-full text-left py-1.5 text-sm transition-colors ${
                      isRouteActive(c.route) ? 'text-brand font-semibold' : 'text-neutral-500 hover:text-ink'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}

export default function Sidebar({ nav, activeTab, onSelect, mobileOpen, onCloseMobile }) {
  const handleSelect = (route) => {
    onSelect(route)
    onCloseMobile?.()
  }

  return (
    <>
      {/* Desktop */}
      <aside className="hidden md:flex w-[240px] shrink-0 h-full bg-sidebar border-r border-neutral-200 flex-col">
        <SidebarContent nav={nav} activeTab={activeTab} onSelect={onSelect} />
      </aside>

      {/* Mobile overlay + drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink/40" onClick={onCloseMobile} aria-hidden />
          <aside className="absolute left-0 top-0 bottom-0 w-[280px] bg-sidebar border-r border-neutral-200 flex flex-col animate-fade-in">
            <div className="h-14 flex items-center justify-between px-5 border-b border-neutral-200">
              <span className="font-bold text-ink tracking-tight">Menu</span>
              <button onClick={onCloseMobile} className="text-neutral-500 hover:text-ink" aria-label="Close menu">
                <X size={18} />
              </button>
            </div>
            <SidebarContent nav={nav} activeTab={activeTab} onSelect={handleSelect} />
          </aside>
        </div>
      )}
    </>
  )
}
