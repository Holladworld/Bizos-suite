import { useState } from 'react'
import { Shield, Menu, X } from 'lucide-react'

const LINKS = [
  { label: 'Home', route: 'landing' },
  { label: 'About', route: 'about' },
  { label: 'Pricing', route: 'pricing' },
  { label: 'Contact', route: 'contact' },
]

export default function PublicNavigation({ onNavigate, onGetStarted, activePage }) {
  const [open, setOpen] = useState(false)
  const go = (route) => {
    setOpen(false)
    onNavigate?.(route)
  }
  const signIn = () => {
    setOpen(false)
    onGetStarted?.()
  }
  const linkClass = (route) => `text-sm transition-colors hover:text-brand ${activePage === route ? 'font-semibold text-brand' : 'font-medium text-neutral-600'}`

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-neutral-100 bg-white/95 shadow-sm backdrop-blur">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <button type="button" onClick={() => go('landing')} className="flex min-w-0 items-center gap-2" aria-label="BizOS Suite home">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white"><Shield size={18} /></span>
          <span className="truncate text-lg font-bold tracking-tight text-ink">BizOS Suite</span>
        </button>
        <div className="hidden items-center gap-6 md:flex">
          {LINKS.map((link) => (
            <button key={link.route} type="button" onClick={() => go(link.route)} className={linkClass(link.route)} aria-current={activePage === link.route ? 'page' : undefined}>
              {link.label}
            </button>
          ))}
          <button type="button" onClick={signIn} className="text-sm font-semibold text-neutral-700 transition-colors hover:text-brand">Sign in</button>
          <button type="button" onClick={() => go('pricing')} className="btn-primary">View plans</button>
        </div>
        <button type="button" onClick={() => setOpen((value) => !value)} className="rounded-lg p-2 text-neutral-700 hover:bg-neutral-100 md:hidden" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </nav>
      {open && (
        <div className="border-t border-neutral-100 bg-white px-4 py-4 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {LINKS.map((link) => (
              <button key={link.route} type="button" onClick={() => go(link.route)} className={`rounded-lg px-3 py-3 text-left text-sm ${activePage === link.route ? 'bg-brand/5 font-semibold text-brand' : 'text-neutral-700 hover:bg-neutral-50'}`} aria-current={activePage === link.route ? 'page' : undefined}>
                {link.label}
              </button>
            ))}
            <button type="button" onClick={signIn} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-brand hover:bg-neutral-50">Sign in</button>
            <button type="button" onClick={() => go('pricing')} className="btn-primary mt-2 w-full">View plans</button>
          </div>
        </div>
      )}
    </header>
  )
}
