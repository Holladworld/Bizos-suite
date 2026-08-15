/**
 * Sidebar Component - Enhanced with collapsible sections, icons, and badges
 */

import { useState } from 'react'
import { 
  X, 
  ChevronDown, 
  ChevronRight,
  LayoutDashboard,
  Wallet,
  ShieldCheck,
  Crown,
  User,
  Compass,
  MessageSquare,
  Settings,
  Building2,
  FileCheck,
  Handshake,
  DollarSign,
  Users,
  Upload,
  ClipboardList,
  Briefcase,
} from 'lucide-react'
import { useIsMobile } from '../../hooks/useMediaQuery'

const iconMap = {
  LayoutDashboard,
  Wallet,
  ShieldCheck,
  Crown,
  User,
  Compass,
  MessageSquare,
  Settings,
  Building2,
  FileCheck,
  Handshake,
  DollarSign,
  Users,
  Upload,
  ClipboardList,
  Briefcase,
}

function SidebarContent({ nav, activeTab, onSelect, isMobile }) {
  const [openSections, setOpenSections] = useState(() => {
    // Auto-expand sections that contain the active tab
    const activeSection = nav.find((item) => {
      if (item.children) {
        return item.children.some((child) => child.route === activeTab)
      }
      return item.route === activeTab
    })
    return activeSection ? [activeSection.id] : []
  })

  const toggleSection = (id) => {
    setOpenSections((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }

  const isRouteActive = (route) => activeTab === route

  return (
    <nav className="flex-1 py-4 overflow-y-auto">
      {nav.map((item) => {
        const hasChildren = item.children && item.children.length > 0
        const isActive = !hasChildren && isRouteActive(item.route)
        const Icon = iconMap[item.icon] || LayoutDashboard
        const isOpen = openSections.includes(item.id)

        return (
          <div key={item.id} className="mb-0.5">
            {!hasChildren ? (
              // Leaf item
              <button
                onClick={() => onSelect(item.route)}
                className={`
                  w-full flex items-center gap-3
                  px-5 py-2.5 text-sm
                  transition-all duration-200
                  ${isActive 
                    ? 'text-brand font-semibold bg-brand-soft/50' 
                    : 'text-ink hover:bg-neutral-100'
                  }
                `}
              >
                <Icon 
                  size={18} 
                  className={isActive ? 'text-brand' : 'text-neutral-400'} 
                />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-brand-soft text-brand rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            ) : (
              // Section with children
              <div>
                <button
                  onClick={() => toggleSection(item.id)}
                  className={`
                    w-full flex items-center justify-between
                    px-5 py-2.5 text-sm
                    transition-colors duration-200
                    text-ink hover:bg-neutral-100
                  `}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} className="text-neutral-400" />
                    <span className="font-semibold">{item.label}</span>
                  </span>
                  <span className="text-neutral-400">
                    {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </span>
                </button>

                {isOpen && (
                  <div className="pl-12 pr-5 pt-1 pb-1">
                    {item.children.map((child) => {
                      const isChildActive = isRouteActive(child.route)
                      const ChildIcon = child.icon ? iconMap[child.icon] : null

                      return (
                        <button
                          key={child.id}
                          onClick={() => onSelect(child.route)}
                          className={`
                            block w-full text-left
                            py-2 px-3 text-sm
                            rounded-lg
                            transition-all duration-200
                            ${isChildActive 
                              ? 'text-brand font-semibold bg-brand-soft/30' 
                              : 'text-neutral-500 hover:text-ink hover:bg-neutral-100'
                            }
                          `}
                        >
                          <span className="flex items-center gap-2.5">
                            {ChildIcon && (
                              <ChildIcon size={14} className={isChildActive ? 'text-brand' : 'text-neutral-400'} />
                            )}
                            {child.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}

export default function Sidebar({ 
  nav, 
  activeTab, 
  onSelect, 
  mobileOpen, 
  onCloseMobile 
}) {
  const isMobile = useIsMobile()

  const handleSelect = (route) => {
    onSelect(route)
    if (isMobile) {
      onCloseMobile?.()
    }
  }

  // Desktop sidebar
  if (!isMobile) {
    return (
      <aside className="hidden md:flex w-[260px] shrink-0 h-full bg-sidebar border-r border-neutral-200 flex-col">
        {/* Logo */}
        <div className="h-14 shrink-0 flex items-center px-5 border-b border-neutral-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-bold">B</span>
            </div>
            <span className="font-bold text-lg text-ink tracking-tight">
              Bizos Suite
            </span>
          </div>
        </div>

        <SidebarContent 
          nav={nav} 
          activeTab={activeTab} 
          onSelect={handleSelect}
          isMobile={false}
        />
      </aside>
    )
  }

  // Mobile sidebar (overlay)
  if (!mobileOpen) return null

  return (
    <div className="md:hidden fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/40" onClick={onCloseMobile} aria-hidden />
      <aside className="absolute left-0 top-0 bottom-0 w-[280px] bg-sidebar border-r border-neutral-200 flex flex-col animate-slide-in">
        <div className="h-14 flex items-center justify-between px-5 border-b border-neutral-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-bold">B</span>
            </div>
            <span className="font-bold text-ink tracking-tight">Bizos Suite</span>
          </div>
          <button 
            onClick={onCloseMobile} 
            className="text-neutral-500 hover:text-ink p-1"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <SidebarContent 
          nav={nav} 
          activeTab={activeTab} 
          onSelect={handleSelect}
          isMobile={true}
        />
      </aside>
    </div>
  )
}


// import { useState } from 'react'
// import { X } from 'lucide-react'

// function SidebarContent({ nav, activeTab, onSelect }) {
//   const [openSections, setOpenSections] = useState(() =>
//     nav.filter((n) => n.children).map((n) => n.id),
//   )

//   const toggleSection = (id) =>
//     setOpenSections((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))

//   const isRouteActive = (route) => activeTab === route

//   return (
//     <nav className="flex-1 py-4 overflow-y-auto">
//       {nav.map((item) => {
//         const leafActive = !item.children && isRouteActive(item.route)
//         return (
//           <div key={item.id} className="mb-1">
//             <button
//               onClick={() => (item.children ? toggleSection(item.id) : onSelect(item.route))}
//               className={`w-full flex items-center justify-between px-5 py-2.5 text-sm transition-colors ${
//                 leafActive ? 'relative text-brand font-semibold' : 'text-ink hover:bg-neutral-100'
//               }`}
//             >
//               {leafActive && (
//                 <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-brand" aria-hidden />
//               )}
//               <span className="flex items-center gap-3">
//                 {item.icon && (
//                   <item.icon size={16} className={leafActive ? 'text-brand' : 'text-neutral-400'} />
//                 )}
//                 {item.label}
//               </span>
//             </button>
//             {item.children && openSections.includes(item.id) && (
//               <div className="pl-14 pr-5 pt-1">
//                 {item.children.map((c) => (
//                   <button
//                     key={c.id}
//                     onClick={() => onSelect(c.route)}
//                     className={`block w-full text-left py-1.5 text-sm transition-colors ${
//                       isRouteActive(c.route) ? 'text-brand font-semibold' : 'text-neutral-500 hover:text-ink'
//                     }`}
//                   >
//                     {c.label}
//                   </button>
//                 ))}
//               </div>
//             )}
//           </div>
//         )
//       })}
//     </nav>
//   )
// }

// export default function Sidebar({ nav, activeTab, onSelect, mobileOpen, onCloseMobile }) {
//   const handleSelect = (route) => {
//     onSelect(route)
//     onCloseMobile?.()
//   }

//   return (
//     <>
//       {/* Desktop */}
//       <aside className="hidden md:flex w-[240px] shrink-0 h-full bg-sidebar border-r border-neutral-200 flex-col">
//         <SidebarContent nav={nav} activeTab={activeTab} onSelect={onSelect} />
//       </aside>

//       {/* Mobile overlay + drawer */}
//       {mobileOpen && (
//         <div className="md:hidden fixed inset-0 z-50">
//           <div className="absolute inset-0 bg-ink/40" onClick={onCloseMobile} aria-hidden />
//           <aside className="absolute left-0 top-0 bottom-0 w-[280px] bg-sidebar border-r border-neutral-200 flex flex-col animate-fade-in">
//             <div className="h-14 flex items-center justify-between px-5 border-b border-neutral-200">
//               <span className="font-bold text-ink tracking-tight">Menu</span>
//               <button onClick={onCloseMobile} className="text-neutral-500 hover:text-ink" aria-label="Close menu">
//                 <X size={18} />
//               </button>
//             </div>
//             <SidebarContent nav={nav} activeTab={activeTab} onSelect={handleSelect} />
//           </aside>
//         </div>
//       )}
//     </>
//   )
// }
