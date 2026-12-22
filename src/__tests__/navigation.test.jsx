// @vitest-environment jsdom
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import MobileNav from '../components/layout/MobileNav'
import PublicNavigation from '../components/PublicNavigation'
import { COMPANY_NAV, STAFF_NAV, PLATFORM_NAV, INVESTOR_NAV, AGENT_NAV } from '../data/nav'
import { pathForTarget, resolveLocation, workspaceHomePath } from '../lib/navigationRoutes'

afterEach(cleanup)

const roleNavigations = [
  ['founder', COMPANY_NAV],
  ['staff', STAFF_NAV],
  ['platform admin', PLATFORM_NAV],
  ['investor', INVESTOR_NAV],
  ['agent', AGENT_NAV],
]

function flatten(items) {
  return items.flatMap((item) => item.children?.length ? flatten(item.children) : [item])
}

describe('role-based mobile navigation', () => {
  it.each(roleNavigations)('%s exposes every permitted destination and sign out', (_role, items) => {
    const onSelect = vi.fn()
    const onLogout = vi.fn()
    render(<MobileNav items={items} activeTab={null} onSelect={onSelect} onLogout={onLogout} />)

    fireEvent.click(screen.getByRole('button', { name: /more navigation options/i }))

    const destinations = flatten(items).filter((item) => item.route !== 'logout')
    for (const destination of destinations) {
      expect(screen.getByRole('button', { name: new RegExp(destination.label, 'i') })).toBeInTheDocument()
    }

    expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /sign out/i }))
    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it('routes a secondary destination selected from More', () => {
    const onSelect = vi.fn()
    render(<MobileNav items={COMPANY_NAV} activeTab="dashboard" onSelect={onSelect} />)
    fireEvent.click(screen.getByRole('button', { name: /more navigation options/i }))
    fireEvent.click(screen.getByRole('button', { name: /financial reports/i }))
    expect(onSelect).toHaveBeenCalledWith('reports')
  })
})

describe('shared public navigation', () => {
  it('shows the same public destinations and highlights the current page', () => {
    render(<PublicNavigation onNavigate={vi.fn()} onGetStarted={vi.fn()} activePage="pricing" />)
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'About' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pricing' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Contact' })).toBeInTheDocument()
  })

  it('supports mobile menu navigation and sign in', () => {
    const onNavigate = vi.fn()
    const onGetStarted = vi.fn()
    render(<PublicNavigation onNavigate={onNavigate} onGetStarted={onGetStarted} activePage="landing" />)
    fireEvent.click(screen.getByRole('button', { name: /open navigation/i }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Contact' }).at(-1))
    expect(onNavigate).toHaveBeenCalledWith('contact')
    fireEvent.click(screen.getByRole('button', { name: /open navigation/i }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' }).at(-1))
    expect(onGetStarted).toHaveBeenCalledTimes(1)
  })
})

describe('browser route helpers', () => {
  it.each([
    ['/', { type: 'public', page: 'landing' }],
    ['/about', { type: 'public', page: 'about' }],
    ['/contact', { type: 'public', page: 'contact' }],
    ['/pricing', { type: 'public', page: 'pricing' }],
    ['/app/ledger', { type: 'workspace', route: 'ledger' }],
    ['/investor/vault/test-token-123', { type: 'investor-vault', token: 'test-token-123' }],
    ['/company/acme-labs', { type: 'company', slug: 'acme-labs' }],
    ['/auth/recovery', { type: 'auth', view: 'password-recovery' }],
    ['/agents/register', { type: 'agent-registration' }],
  ])('resolves %s', (pathname, expected) => {
    expect(resolveLocation(pathname)).toEqual(expected)
  })

  it('generates stable public and role home paths', () => {
    expect(pathForTarget('pricing')).toBe('/pricing')
    expect(pathForTarget('reports')).toBe('/app/reports')
    expect(workspaceHomePath('founder')).toBe('/app/dashboard')
    expect(workspaceHomePath('staff')).toBe('/app/ledger')
    expect(workspaceHomePath('admin')).toBe('/app/overview')
    expect(workspaceHomePath('agent')).toBe('/app/agent-projects')
  })
})
