/**
 * Mobile bottom navigation. Important destinations are pinned; all remaining
 * destinations (including nested sections) stay reachable from More.
 */
import React, { useState } from 'react'
import {
  LayoutDashboard, Wallet, ShieldCheck, Crown, User, Compass, MessageSquare,
  Settings, Building2, FileCheck, Handshake, DollarSign, Users, Upload,
  ClipboardList, Briefcase, FileText, BookOpen, CheckSquare, CreditCard,
  ScrollText, MoreHorizontal, X, Lock, LogOut,
} from 'lucide-react'

const iconMap = {
  LayoutDashboard, Wallet, ShieldCheck, Crown, User, Compass, MessageSquare,
  Settings, Building2, FileCheck, Handshake, DollarSign, Users, Upload,
  ClipboardList, Briefcase, FileText, BookOpen, CheckSquare, CreditCard, ScrollText, Lock, LogOut,
}

function flattenItems(items) {
  return items.flatMap((item) => item.children?.length
    ? item.children.map((child) => ({ ...child, groupLabel: item.label }))
    : [item])
}

export default function MobileNav({ items = [], activeTab, onSelect, onLogout, className = '', ...props }) {
  const [moreOpen, setMoreOpen] = useState(false)
  const flatItems = flattenItems(items)
  const find = (route) => flatItems.find((item) => item.route === route)

  // Pin the most-used destinations where they exist for the current role.
  const roleRoutes = {
    // Founder: the four most-used areas for company owners.
    founder: ['dashboard', 'legal', 'tasks', 'ledger'],
    // Staff: personal work, documents, tasks and activity.
    staff: ['ledger', 'docs', 'tasks', 'activity'],
    // Platform administrators need operational queues immediately available.
    admin: ['overview', 'companies', 'doc-queue', 'revenue'],
    // Investors primarily review shared vaults and company information.
    investor: ['vault', 'documents', 'discover'],
    // Agents need their assigned work and communication tools.
    agent: ['agent-projects', 'agent-chat', 'agent-upload'],
  }
  const role = items.some((item) => item.route === 'overview' || item.id === 'overview')
    ? 'admin'
    : items.some((item) => item.route === 'vault')
      ? 'investor'
      : items.some((item) => item.route === 'agent-projects')
        ? 'agent'
        : items.some((item) => item.route === 'docs')
          ? 'staff'
          : 'founder'
  const preferredRoutes = roleRoutes[role] || roleRoutes.founder
  const pinned = preferredRoutes.map(find).filter(Boolean).slice(0, 4)
  const pinnedRoutes = new Set(pinned.map((item) => item.route))
  const moreItems = flatItems.filter((item) => !pinnedRoutes.has(item.route) && item.route !== 'logout')
  const activeInMore = moreItems.some((item) => item.route === activeTab)
  const activeItem = flatItems.find((item) => item.route === activeTab)
  const IconFor = ({ name, size = 19 }) => {
    const Icon = iconMap[name] || FileText
    return <Icon size={size} />
  }

  const select = (route) => {
    setMoreOpen(false)
    onSelect?.(route)
  }

  return (
    <div className={`md:hidden fixed bottom-0 left-0 right-0 z-40 ${className}`} {...props}>
      {moreOpen && (
        <div className="absolute bottom-full left-2 right-2 mb-2 max-h-[65vh] overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl">
          <div className="flex items-center justify-between px-3 py-2">
            <div>
              <p className="text-sm font-semibold text-ink">More</p>
              <p className="text-xs text-neutral-500">All workspace sections</p>
            </div>
            <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close more menu" className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100">
              <X size={18} />
            </button>
          </div>
          {moreItems.map((item) => {
            const active = activeTab === item.route
            return (
              <button
                type="button"
                key={item.route}
                onClick={() => select(item.route)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition-colors ${active ? 'bg-brand-soft/60 font-semibold text-brand' : 'text-neutral-700 hover:bg-neutral-50'}`}
                aria-current={active ? 'page' : undefined}
              >
                <IconFor name={item.icon || (item.groupLabel === 'Documents' ? 'FileText' : item.groupLabel === 'Compliance' ? 'ShieldCheck' : 'Settings')} />
                <span className="min-w-0 flex-1">{item.label}</span>
                {item.groupLabel && <span className="text-[10px] text-neutral-400">{item.groupLabel}</span>}
              </button>
            )
          })}
          {items.some((item) => item.children?.some((child) => child.route === 'logout')) && (
            <button type="button" onClick={() => { setMoreOpen(false); onLogout?.() }} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-rose-600 hover:bg-rose-50">
              <IconFor name="LogOut" /> Sign out
            </button>
          )}
        </div>
      )}
      <nav className="flex items-stretch justify-around border-t border-neutral-200 bg-white/95 px-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 shadow-[0_-4px_18px_rgba(15,23,42,0.06)] backdrop-blur">
        {pinned.map((item) => {
          const active = activeTab === item.route
          return (
            <button
              type="button"
              key={item.route}
              onClick={() => select(item.route)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 ${active ? 'text-brand' : 'text-neutral-500 hover:text-ink'}`}
              aria-current={active ? 'page' : undefined}
            >
              <IconFor name={item.icon} />
              <span className="max-w-full truncate text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 ${moreOpen || activeInMore ? 'text-brand' : 'text-neutral-500 hover:text-ink'}`}
          aria-expanded={moreOpen}
          aria-label="More navigation options"
        >
          <MoreHorizontal size={19} />
          <span className="max-w-full truncate text-[10px] font-medium leading-none">{activeInMore && activeItem ? activeItem.label : 'More'}</span>
        </button>
      </nav>
    </div>
  )
}

MobileNav.displayName = 'MobileNav'
