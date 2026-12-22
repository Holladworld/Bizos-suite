import { useState } from 'react'
import {
  Shield, FileCheck, ClipboardCheck, Users, ArrowRight, Check,
  ChevronDown, Phone, MessageCircle, Instagram, Music, PlayCircle,
  Building2, Briefcase
} from 'lucide-react'

const CAPABILITIES = [
  {
    icon: FileCheck,
    title: 'Organise company documents',
    description: 'Keep important business records together, with a clear view of what is available and what is missing.',
  },
  {
    icon: ClipboardCheck,
    title: 'Keep up with compliance',
    description: 'Track filing requirements, supporting documents and the work needed to keep your records in order.',
  },
  {
    icon: Shield,
    title: 'Prepare for investor review',
    description: 'Bring key company and financial information together and share records through controlled access.',
  },
]

const AUDIENCES = [
  {
    icon: Building2,
    title: 'Startups and growing businesses',
    description: 'Get your company records organised before a compliance review, funding discussion or major business decision.',
  },
  {
    icon: Users,
    title: 'Investors and fund managers',
    description: 'Review company information through a structured, permission-controlled document space.',
  },
  {
    icon: Briefcase,
    title: 'Compliance professionals',
    description: 'Help businesses prepare documents and manage the work involved in staying up to date.',
  },
]

const STEPS = [
  ['Bring your records together', 'Add your company documents and key business information.'],
  ['See what needs attention', 'Review missing records, outstanding requirements and readiness gaps.'],
  ['Share when you are ready', 'Give the right people access to the information they need.'],
]

function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl shadow-neutral-900/5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
            <Building2 size={19} />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Company workspace</p>
            <p className="text-xs text-neutral-500">Your business records, together</p>
          </div>
        </div>
        <div className="space-y-3 pt-5">
          {[
            ['Company documents', 'Organised'],
            ['Compliance requirements', 'Review needed'],
            ['Financial records', 'In progress'],
            ['Investor information', 'Ready to share'],
          ].map(([label, status], index) => (
            <div key={label} className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  {index === 0 ? <FileCheck size={16} /> : index === 1 ? <ClipboardCheck size={16} /> : index === 2 ? <Building2 size={16} /> : <Shield size={16} />}
                </div>
                <span className="text-sm font-medium text-neutral-700">{label}</span>
              </div>
              <span className="shrink-0 text-xs text-neutral-500">{status}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-2 border-t border-neutral-100 pt-4 text-xs text-neutral-500">
          <Check size={14} className="text-brand" />
          <span>One place to manage your business information</span>
        </div>
      </div>
    </div>
  )
}

export default function Landing({ onNavigate, onGetStarted }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = (target) => {
    setMobileMenuOpen(false)
    onNavigate(target)
  }
  const signIn = () => {
    setMobileMenuOpen(false)
    onGetStarted()
  }

  return (
    <div className="min-h-screen bg-white text-ink">
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-neutral-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-6">
          <button onClick={() => navigate('landing')} className="flex items-center gap-2" aria-label="BizOS Suite home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
              <Shield size={18} />
            </span>
            <span className="text-lg font-bold tracking-tight text-ink">BizOS Suite</span>
          </button>
          <div className="hidden items-center gap-6 md:flex">
            <button onClick={() => navigate('about')} className="text-sm text-neutral-600 transition-colors hover:text-brand">About</button>
            <button onClick={() => navigate('pricing')} className="text-sm text-neutral-600 transition-colors hover:text-brand">Pricing</button>
            <button onClick={() => navigate('contact')} className="text-sm text-neutral-600 transition-colors hover:text-brand">Contact</button>
            <button onClick={signIn} className="text-sm font-semibold text-neutral-700 transition-colors hover:text-brand">Sign in</button>
            <button onClick={() => navigate('pricing')} className="btn-primary">View plans</button>
          </div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="rounded-lg p-2 text-neutral-700 md:hidden" aria-label="Toggle navigation">
            <ChevronDown size={20} className={mobileMenuOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-neutral-100 bg-white px-5 py-4 md:hidden">
            <button onClick={() => navigate('about')} className="block w-full text-left text-sm text-neutral-700">About</button>
            <button onClick={() => navigate('pricing')} className="block w-full text-left text-sm text-neutral-700">Pricing</button>
            <button onClick={() => navigate('contact')} className="block w-full text-left text-sm text-neutral-700">Contact</button>
            <button onClick={signIn} className="block w-full text-left text-sm font-semibold text-brand">Sign in</button>
            <button onClick={() => navigate('pricing')} className="btn-primary w-full">View plans</button>
          </div>
        )}
      </nav>

      <main>
        <section className="relative overflow-hidden px-5 pb-14 pt-24 md:px-6 md:pb-20 md:pt-28">
          <div className="pointer-events-none absolute right-0 top-10 -z-0 h-80 w-80 rounded-full bg-brand/5 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="max-w-xl">
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-brand">Business records. Better organised.</p>
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-ink md:text-5xl lg:text-6xl">
                Keep your business records in order.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-neutral-600 md:text-lg">
                BizOS helps you organise company documents, track compliance requirements and prepare information for investors — all in one place.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button onClick={() => navigate('pricing')} className="btn-primary inline-flex items-center gap-2">
                  View plans <ArrowRight size={16} />
                </button>
                <button onClick={() => navigate('demo')} className="btn-secondary inline-flex items-center gap-2">
                  <PlayCircle size={16} /> See how it works
                </button>
              </div>
              <p className="mt-4 text-sm text-neutral-500">For startups, growing businesses and the people who support them.</p>
            </div>
            <div className="pt-1 lg:pt-2">
              <HeroPreview />
            </div>
          </div>
        </section>

        <section className="border-y border-neutral-100 bg-neutral-50 px-5 py-14 md:px-6 md:py-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">The essentials, in one place.</h2>
              <p className="mt-3 leading-7 text-neutral-600">Spend less time chasing paperwork and more time moving your business forward.</p>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {CAPABILITIES.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-xl border border-neutral-200 bg-white p-6">
                  <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand"><Icon size={20} /></span>
                  <h3 className="text-base font-bold text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-14 md:px-6 md:py-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">Built for the people behind a business.</h2>
              <p className="mt-3 leading-7 text-neutral-600">Whether you are building a company, reviewing one or helping it stay organised, BizOS gives you a clearer way to work with business information.</p>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {AUDIENCES.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-xl border border-neutral-200 p-6">
                  <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand"><Icon size={20} /></span>
                  <h3 className="text-base font-bold text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-neutral-50 px-5 py-14 md:px-6 md:py-16">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">A clearer way to get ready.</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {STEPS.map(([title, description], index) => (
                <div key={title} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{index + 1}</span>
                  <div>
                    <h3 className="font-bold text-ink">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-14 md:px-6 md:py-16">
          <div className="mx-auto max-w-4xl rounded-2xl bg-ink px-6 py-10 text-center md:px-12 md:py-14">
            <h2 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Get your business information in order.</h2>
            <p className="mx-auto mt-3 max-w-xl leading-7 text-neutral-300">See how BizOS can help you organise records, manage compliance work and prepare for what comes next.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button onClick={() => navigate('pricing')} className="btn-primary inline-flex items-center gap-2">View plans <ArrowRight size={16} /></button>
              <button onClick={() => navigate('contact')} className="inline-flex items-center gap-2 border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10">Talk to us</button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white px-5 py-10 md:px-6">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white"><Shield size={18} /></span>
              <span className="text-lg font-bold text-ink">BizOS Suite</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-500">A simpler way to organise business records, compliance work and investor information.</p>
            <div className="mt-4 flex items-center gap-3">
              <a href="https://instagram.com/officialbizos" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:border-brand hover:text-brand"><Instagram size={17} /></a>
              <a href="https://wa.me/2348142243764" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:border-brand hover:text-brand"><MessageCircle size={17} /></a>
              <a href="https://tiktok.com/@officialbizos" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:border-brand hover:text-brand"><Music size={17} /></a>
              <a href="tel:08142243764" aria-label="Call BizOS" className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:border-brand hover:text-brand"><Phone size={17} /></a>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">Explore</h3>
            <div className="mt-3 space-y-2">
              <button onClick={() => navigate('about')} className="block text-sm text-neutral-500 hover:text-brand">About</button>
              <button onClick={() => navigate('pricing')} className="block text-sm text-neutral-500 hover:text-brand">Pricing</button>
              <button onClick={() => navigate('contact')} className="block text-sm text-neutral-500 hover:text-brand">Contact</button>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">Get involved</h3>
            <div className="mt-3 space-y-2">
              <button onClick={() => navigate('agent-registration')} className="block text-sm text-neutral-500 hover:text-brand">Become an agent</button>
              <button onClick={signIn} className="block text-sm text-neutral-500 hover:text-brand">Sign in</button>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-7xl border-t border-neutral-100 pt-6 text-center">
          <p className="text-xs text-neutral-400">© {new Date().getFullYear()} BizOS Suite. Powered by Vobels Limited.</p>
        </div>
      </footer>
    </div>
  )
}
