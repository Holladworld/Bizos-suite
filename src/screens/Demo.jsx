import { useState } from 'react'
import { 
  Shield, ArrowLeft, Play, X, Check, ArrowRight, 
  FileCheck, Users, TrendingUp, Lock, Crown, Globe,
  Sparkles, Rocket, Star
} from 'lucide-react'

export default function Demo({ onNavigate, onGetStarted }) {
  const [showVideo, setShowVideo] = useState(false)

  const features = [
    { icon: Shield, title: 'Document Vault', desc: 'Upload, organize, and verify all corporate documents in one place.' },
    { icon: FileCheck, title: 'Smart Verification', desc: 'AI-powered document validation with real-time governance scoring.' },
    { icon: Crown, title: 'Investor Portal', desc: 'Secure, time-limited vault access for investors.' },
    { icon: TrendingUp, title: 'Readiness Scoring', desc: 'Proprietary algorithm that flags gaps before investors find them.' },
    { icon: Lock, title: 'Audit Trail', desc: 'Immutable blockchain-backed audit logs for full accountability.' },
    { icon: Globe, title: 'Global Compliance', desc: 'Multi-jurisdictional support across Africa and beyond.' },
  ]

  const steps = [
    { number: '01', title: 'Upload Documents', desc: 'Add all your corporate documents to the secure vault.' },
    { number: '02', title: 'Get Verified', desc: 'Our platform verifies and scores your governance readiness.' },
    { number: '03', title: 'Share with Investors', desc: 'Generate secure tokens to share verified documents.' },
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md shadow-sm border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-ink rounded-lg flex items-center justify-center">
              <Shield size={18} className="text-white" />
            </div>
            <span className="font-bold text-lg text-ink">Bizos Suite</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => onNavigate('landing')} className="text-sm font-medium text-neutral-600 hover:text-brand transition-colors">
              Home
            </button>
            <button onClick={onGetStarted} className="text-sm font-semibold text-brand hover:text-brand-dark transition-colors">
              Sign In
            </button>
            <button onClick={() => onNavigate('pricing')} className="btn-primary text-sm">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-12 px-6 bg-gradient-to-br from-neutral-50 to-white">
        <div className="max-w-4xl mx-auto text-center">
          <button onClick={() => onNavigate('landing')} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors mb-8">
            <ArrowLeft size={16} /> Back to Home
          </button>
          
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-soft text-brand text-xs font-semibold rounded-full border border-brand/10 mb-4">
            <Sparkles size={12} /> Demo
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-ink tracking-tight">
            See Bizos Suite in <span className="text-brand">Action</span>
          </h1>
          <p className="mt-4 text-lg text-neutral-600 max-w-2xl mx-auto">
            Watch how companies prepare for due diligence, manage compliance, and attract investors.
          </p>
        </div>
      </section>

      {/* Video Section */}
      <section className="px-6 pb-16">
        <div className="max-w-4xl mx-auto">
          <div 
            className="relative bg-ink rounded-2xl overflow-hidden cursor-pointer group"
            onClick={() => setShowVideo(true)}
          >
            <div className="aspect-video bg-gradient-to-br from-brand/20 to-ink flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 bg-brand rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                  <Play size={32} className="text-white ml-1" />
                </div>
                <p className="text-white/70 text-sm mt-4">Click to play demo</p>
                <p className="text-white/40 text-xs mt-1">3-minute walkthrough</p>
              </div>
            </div>
            
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-ink/80 to-transparent p-6">
              <div className="flex flex-wrap gap-6 text-white/80 text-sm">
                <span className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Document Management</span>
                <span className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Compliance Scoring</span>
                <span className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Investor Portal</span>
              </div>
            </div>
          </div>

          {/* Video Modal */}
          {showVideo && (
            <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-ink/80">
              <div className="relative bg-white rounded-2xl max-w-3xl w-full p-4">
                <button 
                  onClick={() => setShowVideo(false)} 
                  className="absolute -top-10 right-0 text-white hover:text-neutral-300 transition-colors"
                >
                  <X size={24} />
                </button>
                <div className="aspect-video bg-ink rounded-lg flex items-center justify-center">
                  <div className="text-center text-white/60">
                    <p className="text-lg">Demo video coming soon</p>
                    <p className="text-sm mt-2">In the meantime, explore the features below</p>
                  </div>
                </div>
                <p className="text-xs text-muted text-center mt-4">Contact us for a personalized live demo</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-6 bg-neutral-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-ink tracking-tight">
              What you can do with <span className="text-brand">Bizos Suite</span>
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <div key={feature.title} className="p-6 bg-white border border-neutral-200 rounded-xl hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-brand-soft rounded-xl flex items-center justify-center mb-4">
                    <Icon size={20} className="text-brand" />
                  </div>
                  <h3 className="text-sm font-semibold text-ink">{feature.title}</h3>
                  <p className="text-xs text-muted mt-1">{feature.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-6 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-ink tracking-tight">
              How it <span className="text-brand">works</span>
            </h2>
            <p className="mt-2 text-sm text-muted">Three simple steps to investor readiness</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step) => (
              <div key={step.number} className="text-center">
                <div className="w-16 h-16 bg-brand-soft rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold text-brand">{step.number}</span>
                </div>
                <h3 className="text-sm font-semibold text-ink">{step.title}</h3>
                <p className="text-xs text-muted mt-1">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-6 bg-ink">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Ready to get started?
          </h2>
          <p className="mt-4 text-lg text-neutral-300">
            Start your 14-day free trial. No credit card required.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button onClick={() => onNavigate('login')} className="btn-primary flex items-center gap-2">
              Start Free Trial <ArrowRight size={16} />
            </button>
            <button onClick={() => onNavigate('pricing')} className="px-6 py-3 border border-white/20 text-white rounded-lg font-semibold hover:bg-white/10 transition-colors">
              View Pricing
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-neutral-200 bg-white">
        <div className="max-w-7xl mx-auto text-center text-xs text-muted">
          © 2026 Bizos Suite. All rights reserved. Built in Nigeria for Africa.
        </div>
      </footer>
    </div>
  )
}