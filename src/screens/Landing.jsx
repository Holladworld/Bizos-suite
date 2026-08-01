import { useState, useEffect, useRef } from 'react'
import { Shield, FileCheck, Users, TrendingUp, ArrowRight, Check, Star, Lock, Zap, Globe, ChevronDown, Phone, MessageCircle, Instagram, Music } from 'lucide-react'

const HERO_IMG = 'https://images.pexels.com/photos/8547282/pexels-photo-8547282.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'
const TEAM_IMG = 'https://images.pexels.com/photos/3894376/pexels-photo-3894376.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'
const DASHBOARD_IMG = 'https://images.pexels.com/photos/7793118/pexels-photo-7793118.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'
const MEETING_IMG = 'https://images.pexels.com/photos/7433853/pexels-photo-7433853.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'

function useInView(threshold = 0.15) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setInView(true)
    }, { threshold })
    obs.observe(el)
    return () => obs.disconnect()
  }, [threshold])
  return [ref, inView]
}

function FadeIn({ children, delay = 0, className = '' }) {
  const [ref, inView] = useInView()
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(24px)',
        transition: `opacity 0.6s ease ${delay}s, transform 0.6s ease ${delay}s`,
      }}
    >
      {children}
    </div>
  )
}

const FEATURES = [
  { icon: Shield, title: 'Compliance Vault', desc: 'Securely store and manage every corporate document — from CAC filings to tax clearance certificates — in one encrypted vault.' },
  { icon: FileCheck, title: 'Document Verification', desc: 'Platform admins verify your documents and assign a real-time governance score that investors trust.' },
  { icon: Users, title: 'Investor Portal', desc: 'Share a secure, time-limited vault link with investors. Control who sees what, and track every access.' },
  { icon: TrendingUp, title: 'Readiness Scoring', desc: 'Know exactly how ready you are for due diligence. Our algorithm flags gaps before investors find them.' },
  { icon: Lock, title: 'Audit Trail', desc: 'Every action — uploads, views, approvals — is logged immutably. Full transparency for stakeholders.' },
  { icon: Globe, title: 'Built for Africa', desc: 'Designed around Nigerian and pan-African regulatory frameworks. CAC, FIRS, and sector-specific compliance built in.' },
]

const STATS = [
  { value: '500+', label: 'Companies Onboarded' },
  { value: '12K+', label: 'Documents Verified' },
  { value: '98%', label: 'Due Diligence Pass Rate' },
  { value: '24/7', label: 'Platform Uptime' },
]

const TESTIMONIALS = [
  { name: 'Adaeze Okonkwo', role: 'CEO, GreenPath Agric', quote: 'Bizos Suite transformed how we prepare for investor due diligence. Our governance score went from 40% to 92% in three months.', rating: 5 },
  { name: 'Tunde Bakare', role: 'CFO, Lagos Energy Co.', quote: 'The investor portal alone closed our Series A. Investors could verify everything without chasing us for documents.', rating: 5 },
  { name: 'Fatima Ibrahim', role: 'Founder, Northern Logistics', quote: 'We used to spend weeks gathering compliance documents. Now it takes minutes. The audit trail gives investors confidence.', rating: 5 },
]

const AUDIENCES = [
  { icon: TrendingUp, title: 'Startups Raising Capital', desc: 'Prepare for due diligence before investors ask. Show a verified governance score that sets you apart.' },
  { icon: FileCheck, title: 'SMEs & Growing Companies', desc: 'Stay on top of CAC filings, tax clearance, and sector permits without spreadsheets and scattered folders.' },
  { icon: Users, title: 'Investors & Fund Managers', desc: 'Access verified company vaults with confidence. Every document is authenticated and audit-trail backed.' },
  { icon: Shield, title: 'Compliance Agents', desc: 'Offer document preparation and verification services through our agent network. Earn while you help companies stay compliant.' },
]

export default function Landing({ onNavigate, onGetStarted }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-ink rounded-lg flex items-center justify-center">
              <Shield size={18} className="text-white" />
            </div>
            <span className={`font-bold text-lg tracking-tight ${scrolled ? 'text-ink' : 'text-ink'}`}>Bizos Suite</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <button onClick={() => onNavigate('about')} className={`text-sm font-medium hover:text-brand transition-colors ${scrolled ? 'text-neutral-700' : 'text-neutral-700'}`}>About</button>
            <button onClick={() => onNavigate('pricing')} className={`text-sm font-medium hover:text-brand transition-colors ${scrolled ? 'text-neutral-700' : 'text-neutral-700'}`}>Pricing</button>
            <button onClick={() => onNavigate('contact')} className={`text-sm font-medium hover:text-brand transition-colors ${scrolled ? 'text-neutral-700' : 'text-neutral-700'}`}>Contact</button>
            <button onClick={onGetStarted} className="text-sm font-semibold text-brand hover:text-brand-dark transition-colors">Sign In</button>
            <button onClick={() => onNavigate('pricing')} className="btn-primary text-sm">Get Started</button>
          </div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2">
            <ChevronDown size={20} className={`transition-transform ${mobileMenuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-neutral-200 px-6 py-4 space-y-3">
            <button onClick={() => onNavigate('about')} className="block text-sm font-medium text-neutral-700">About</button>
            <button onClick={() => onNavigate('pricing')} className="block text-sm font-medium text-neutral-700">Pricing</button>
            <button onClick={() => onNavigate('contact')} className="block text-sm font-medium text-neutral-700">Contact</button>
            <button onClick={onGetStarted} className="block text-sm font-semibold text-brand">Sign In</button>
            <button onClick={() => onNavigate('pricing')} className="btn-primary text-sm w-full">Get Started</button>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-50 via-white to-neutral-100" />
        <div className="absolute top-20 right-0 w-96 h-96 bg-brand-soft rounded-full blur-3xl opacity-30" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-50 rounded-full blur-3xl opacity-40" />
        <div className="relative max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <FadeIn>
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-brand-soft text-brand text-xs font-semibold rounded-full mb-6">
                <Zap size={12} /> Built for African Businesses
              </span>
            </FadeIn>
            <FadeIn delay={0.1}>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-ink leading-[1.1] tracking-tight">
                Governance readiness,<br /><span className="text-brand">simplified.</span>
              </h1>
            </FadeIn>
            <FadeIn delay={0.2}>
              <p className="mt-6 text-lg text-neutral-600 leading-relaxed max-w-lg">
                The all-in-one platform for compliance management, document verification, and investor due diligence preparation. Built for Nigerian and pan-African companies.
              </p>
            </FadeIn>
            <FadeIn delay={0.3}>
              <div className="mt-8 flex flex-wrap gap-4">
                <button onClick={() => onNavigate('pricing')} className="btn-primary flex items-center gap-2">
                  Start Free Trial <ArrowRight size={16} />
                </button>
                <button onClick={() => onNavigate('about')} className="btn-secondary">
                  Learn More
                </button>
              </div>
            </FadeIn>
            <FadeIn delay={0.4}>
              <div className="mt-8 flex items-center gap-6 text-sm text-neutral-500">
                <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-600" /> No credit card required</span>
                <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-600" /> 14-day trial</span>
              </div>
            </FadeIn>
          </div>
          <FadeIn delay={0.3} className="relative">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-tr from-brand-soft to-emerald-50 rounded-2xl blur-2xl opacity-50" />
              <img
                src={HERO_IMG}
                alt="African business professionals collaborating in a modern office"
                className="relative rounded-2xl shadow-2xl w-full object-cover aspect-[4/3]"
                loading="eager"
              />
              <div className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-xl p-4 flex items-center gap-3 animate-float">
                <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <FileCheck size={20} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink">Governance Score</p>
                  <p className="text-lg font-bold text-emerald-600">92%</p>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-6 bg-ink text-white">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((stat, i) => (
            <FadeIn key={stat.label} delay={i * 0.1}>
              <div className="text-center">
                <p className="text-3xl md:text-4xl font-bold text-brand">{stat.value}</p>
                <p className="mt-2 text-sm text-neutral-400">{stat.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <FadeIn>
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-ink tracking-tight">Everything you need to be investor-ready</h2>
              <p className="mt-4 text-lg text-neutral-600">From document management to investor access — all in one platform.</p>
            </div>
          </FadeIn>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {FEATURES.map((feature, i) => (
              <FadeIn key={feature.title} delay={(i % 3) * 0.1}>
                <div className="group p-6 rounded-2xl border border-neutral-200 hover:border-brand hover:shadow-lg transition-all duration-300">
                  <div className="w-12 h-12 bg-brand-soft rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <feature.icon size={24} className="text-brand" />
                  </div>
                  <h3 className="text-lg font-semibold text-ink mb-2">{feature.title}</h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{feature.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard Preview */}
      <section className="py-24 px-6 bg-neutral-50">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <FadeIn>
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-ink tracking-tight">A dashboard investors trust</h2>
              <p className="mt-4 text-lg text-neutral-600">Every document verified. Every action logged. Every score backed by evidence.</p>
              <div className="mt-8 space-y-4">
                {[
                  'Real-time governance and readiness scores',
                  'Document queue with admin verification',
                  'Investor vault with time-limited access tokens',
                  'Full audit trail for every action',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                      <Check size={14} className="text-emerald-600" />
                    </div>
                    <span className="text-sm text-neutral-700">{item}</span>
                  </div>
                ))}
              </div>
              <button onClick={onGetStarted} className="btn-primary mt-8 flex items-center gap-2">
                See it in action <ArrowRight size={16} />
              </button>
            </div>
          </FadeIn>
          <FadeIn delay={0.2} className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-brand-soft to-emerald-50 rounded-2xl blur-2xl opacity-50" />
            <img
              src={DASHBOARD_IMG}
              alt="Financial analytics dashboard on laptop"
              className="relative rounded-2xl shadow-2xl w-full object-cover aspect-[4/3]"
              loading="lazy"
            />
          </FadeIn>
        </div>
      </section>

      {/* Target Audiences */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <FadeIn>
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-ink tracking-tight">Who is Bizos Suite for?</h2>
              <p className="mt-4 text-lg text-neutral-600">Whether you're raising capital, managing compliance, or investing — we've built something for you.</p>
            </div>
          </FadeIn>
          <div className="grid md:grid-cols-2 gap-8">
            {AUDIENCES.map((audience, i) => (
              <FadeIn key={audience.title} delay={(i % 2) * 0.1}>
                <div className="flex gap-5 p-6 rounded-2xl bg-neutral-50 hover:bg-white hover:shadow-lg transition-all duration-300">
                  <div className="w-14 h-14 bg-ink rounded-xl flex items-center justify-center shrink-0">
                    <audience.icon size={26} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-ink mb-2">{audience.title}</h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{audience.desc}</p>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-ink text-white">
        <div className="max-w-7xl mx-auto">
          <FadeIn>
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Trusted by African founders</h2>
              <p className="mt-4 text-lg text-neutral-400">See what companies using Bizos Suite have to say.</p>
            </div>
          </FadeIn>
          <div className="grid md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t, i) => (
              <FadeIn key={t.name} delay={i * 0.1}>
                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                  <div className="flex gap-1 mb-4">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} size={16} className="text-amber-400 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-neutral-300 leading-relaxed mb-4">"{t.quote}"</p>
                  <div>
                    <p className="text-sm font-semibold text-white">{t.name}</p>
                    <p className="text-xs text-neutral-400">{t.role}</p>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <FadeIn>
            <div className="relative p-12 rounded-3xl bg-gradient-to-br from-ink to-neutral-800 overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-brand-soft rounded-full blur-3xl opacity-20" />
              <div className="relative">
                <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">Ready to become investor-ready?</h2>
                <p className="mt-4 text-lg text-neutral-300">Start your 14-day free trial. No credit card required.</p>
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  <button onClick={() => onNavigate('pricing')} className="btn-primary flex items-center gap-2">
                    View Pricing <ArrowRight size={16} />
                  </button>
                  <button onClick={() => onNavigate('contact')} className="px-6 py-3 border border-white/20 text-white rounded-lg font-semibold hover:bg-white/10 transition-colors">
                    Talk to Us
                  </button>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 bg-neutral-50 border-t border-neutral-200">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-ink rounded-lg flex items-center justify-center">
                <Shield size={18} className="text-white" />
              </div>
              <span className="font-bold text-ink">Bizos Suite</span>
            </div>
            <p className="text-sm text-neutral-500">Governance readiness for African businesses.</p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink mb-3">Product</h4>
            <div className="space-y-2">
              <button onClick={() => onNavigate('pricing')} className="block text-sm text-neutral-500 hover:text-brand">Pricing</button>
              <button onClick={onGetStarted} className="block text-sm text-neutral-500 hover:text-brand">Sign In</button>
              <button onClick={() => onNavigate('about')} className="block text-sm text-neutral-500 hover:text-brand">About</button>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink mb-3">Company</h4>
            <div className="space-y-2">
              <button onClick={() => onNavigate('about')} className="block text-sm text-neutral-500 hover:text-brand">About Us</button>
              <button onClick={() => onNavigate('contact')} className="block text-sm text-neutral-500 hover:text-brand">Contact</button>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink mb-3">Connect</h4>
            <div className="space-y-3">
              <a href="tel:08142243764" className="flex items-center gap-2 text-sm text-neutral-500 hover:text-brand">
                <Phone size={14} /> 08142243764
              </a>
              <a href="https://wa.me/2348142243764" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-neutral-500 hover:text-brand">
                <MessageCircle size={14} /> WhatsApp
              </a>
              <a href="https://instagram.com/officialbizos" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-neutral-500 hover:text-brand">
                <Instagram size={14} /> @officialbizos
              </a>
              <a href="https://tiktok.com/@officialbizos" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-neutral-500 hover:text-brand">
                <Music size={14} /> @officialbizos
              </a>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink mb-3">Legal</h4>
            <div className="space-y-2">
              <span className="block text-sm text-neutral-500">Privacy Policy</span>
              <span className="block text-sm text-neutral-500">Terms of Service</span>
              <span className="block text-sm text-neutral-500">NDPR Compliant</span>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-8 pt-8 border-t border-neutral-200">
          <p className="text-xs text-neutral-400 text-center">© 2026 Bizos Suite. All rights reserved. Built in Nigeria for Africa. Powered by Vobels Limited.</p>
        </div>
      </footer>
    </div>
  )
}
