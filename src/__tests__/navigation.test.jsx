// @vitest-environment jsdom
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import MobileNav from '../components/layout/MobileNav'
import PublicNavigation from '../components/PublicNavigation'
import OnboardingWizard from '../components/OnboardingWizard'
import InvestorVault from '../screens/InvestorVault'
import { vaultApi } from '../lib/api'
import { COMPANY_NAV, STAFF_NAV, PLATFORM_NAV, INVESTOR_NAV, AGENT_NAV } from '../data/nav'
import { pathForTarget, resolveLocation, workspaceHomePath } from '../lib/navigationRoutes'

vi.mock('../lib/storage', () => ({ getSignedUrlByPath: vi.fn() }))

vi.mock('../lib/api', () => ({
  vaultApi: {
    validateToken: vi.fn().mockResolvedValue({ data: { companies: { id: 'company-1', name: 'Test Company', country: 'Nigeria', currency: 'NGN' }, investor_email: 'investor@example.com', expires_at: '2027-01-01T00:00:00Z' }, error: null }),
    getVerifiedDocs: vi.fn().mockResolvedValue({ data: [] }),
  },
}))

afterEach(cleanup)

const roleNavigations = [
  ['founder', COMPANY_NAV, ['Overview', 'Document Vault & Uploads', 'Compliance Tasks', 'Ledger']],
  ['staff', STAFF_NAV, ['My Ledger', 'Documents', 'My Tasks', 'Team Activity']],
  ['platform admin', PLATFORM_NAV, ['Overview', 'Companies', 'Document Queue', 'Revenue']],
  ['investor', INVESTOR_NAV, ['Vault', 'Documents', 'Discover']],
  ['agent', AGENT_NAV, ['Projects', 'Chat', 'Upload']],
]

function flatten(items) {
  return items.flatMap((item) => item.children?.length ? flatten(item.children) : [item])
}

describe('role-based mobile navigation', () => {
  it.each(roleNavigations)('%s pins key destinations and exposes every other permitted destination', (_role, items, expectedPinned) => {
    const onSelect = vi.fn()
    const onLogout = vi.fn()
    render(<MobileNav items={items} activeTab={null} onSelect={onSelect} onLogout={onLogout} />)

    for (const label of expectedPinned) {
      expect(screen.getByRole('button', { name: new RegExp(label, 'i') })).toBeInTheDocument()
    }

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
    ['/about/', { type: 'public', page: 'about' }],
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

describe('progressive onboarding', () => {
  it('asks founders for profile and business basics before optional verification', async () => {
    const onSave = vi.fn().mockResolvedValue(true)
    const onClose = vi.fn()
    render(<OnboardingWizard open role="founder" onSave={onSave} onClose={onClose} />)

    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Ada Founder' } })
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(screen.getByText('Your business')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Your registered or trading name'), { target: { value: 'Ada Ventures Ltd' } })
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(screen.getByText(/these details are optional/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /do this later/i }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave.mock.calls[0][0].businessName).toBe('Ada Ventures Ltd')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not require company details from staff accounts', async () => {
    const onSave = vi.fn().mockResolvedValue(true)
    render(<OnboardingWizard open role="staff" onSave={onSave} onClose={vi.fn()} />)

    expect(screen.getByText(/Step 1 of 2/)).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Staff Member' } })
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(screen.getByText(/these details are optional/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /do this later/i }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave.mock.calls[0][0].businessName).toBe('')
  })
})

describe('investor read-only vault navigation', () => {
  it('opens from a token route and exposes a working exit action', async () => {
    const onExit = vi.fn()
    render(<InvestorVault token="test-token" onExit={onExit} />)
    expect(await screen.findByText('Test Company')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /exit/i }))
    expect(onExit).toHaveBeenCalledTimes(1)
    expect(vaultApi.validateToken).toHaveBeenCalledWith('test-token')
  })
})
