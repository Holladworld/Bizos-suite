import { useState } from 'react'
import { X, ChevronRight, ChevronLeft, Building2, User, Briefcase, ShieldCheck } from 'lucide-react'
import { COUNTRIES, INDUSTRIES } from '../lib/localization'
import { getCountryIdTypes } from '../lib/idTypes'

const EMPTY = {
  fullName: '',
  idType: '',
  phone: '',
  address: '',
  businessName: '',
  country: 'Nigeria',
  corporateAddress: '',
  industry: INDUSTRIES[0],
}

const STEPS = [
  { title: 'Your profile', description: 'Start with the basics.', icon: UserRound },
  { title: 'Your business', description: 'Set up your company workspace.', icon: BriefcaseBusiness },
  { title: 'Verification and addresses', description: 'Add details when you are ready.', icon: ShieldCheck },
]

export default function OnboardingWizard({ open, onClose, onSave, onSkip, role = 'founder' }) {
  const [step, setStep] = useState(1)
  const [data, setData] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const isFounder = role === 'founder'
  const visibleSteps = isFounder ? STEPS : [STEPS[0], STEPS[2]]
  const finalStep = visibleSteps.length

  if (!open) return null

  const set = (key, value) => setData((previous) => ({ ...previous, [key]: value }))
  const profileValid = Boolean(data.fullName.trim())
  const businessValid = !isFounder || Boolean(data.businessName.trim() && data.country && data.industry)

  const finish = async () => {
    if (!profileValid || !businessValid || saving) return
    setSaving(true)
    try {
      const saved = await onSave?.(data)
      if (saved === false) return
      setData(EMPTY)
      setStep(1)
      onClose?.()
    } finally {
      setSaving(false)
    }
  }

  const skipOptionalStep = () => finish()
  const isVerificationStep = isFounder ? step === 3 : step === 2
  const isBusinessStep = isFounder && step === 2
  const stepInfo = visibleSteps[step - 1]
  const close = () => {
    setStep(1)
    onClose?.()
  }
  const StepIcon = stepInfo.icon

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/40 px-3 py-4 sm:px-5 sm:py-8" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="relative flex max-h-[min(92dvh,760px)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl">
        <header className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white"><Building2 size={19} /></span>
            <div className="min-w-0">
              <h2 id="onboarding-title" className="text-base font-bold text-ink">Set up your workspace</h2>
              <p className="text-xs text-neutral-500">Step {step} of {finalStep} · {stepInfo.title}</p>
            </div>
          </div>
          <button type="button" onClick={close} aria-label="Close onboarding" className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"><X size={19} /></button>
        </header>

        <div className="shrink-0 px-4 pt-4 sm:px-6">
          <div className="flex gap-2" aria-label="Onboarding progress">
            {visibleSteps.map((item, index) => (
              <div key={item.title} className={`h-1.5 flex-1 rounded-full ${index < step ? 'bg-brand' : 'bg-neutral-100'}`} />
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <StepIcon size={17} className="text-brand" />
            <div>
              <p className="text-sm font-semibold text-ink">{stepInfo.title}</p>
              <p className="text-xs text-neutral-500">{stepInfo.description}</p>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {step === 1 && (
            <div className="space-y-4">
              <Field label="Your full name" hint="Use the name you want shown in your workspace.">
                <input autoComplete="name" value={data.fullName} onChange={(event) => set('fullName', event.target.value)} className="input-box" placeholder="Full name" />
              </Field>
              <Field label="Phone number" hint="Optional for now. You can add it in your profile later.">
                <input type="tel" autoComplete="tel" value={data.phone} onChange={(event) => set('phone', event.target.value)} className="input-box" placeholder="+234 800 000 0000" />
              </Field>
            </div>
          )}

          {isBusinessStep && (
            <div className="space-y-4">
              <Field label="Business or company name">
                <input autoComplete="organization" value={data.businessName} onChange={(event) => set('businessName', event.target.value)} className="input-box" placeholder="Your registered or trading name" />
              </Field>
              <Field label="Operating country">
                <select value={data.country} onChange={(event) => set('country', event.target.value)} className="input-box">
                  {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
                </select>
              </Field>
              <Field label="Industry">
                <select value={data.industry} onChange={(event) => set('industry', event.target.value)} className="input-box">
                  {INDUSTRIES.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
                </select>
              </Field>
            </div>
          )}

          {isVerificationStep && (
            <div className="space-y-4">
              <div className="rounded-xl border border-brand/15 bg-brand/5 p-3 text-sm leading-6 text-neutral-700">
                These details are optional during initial setup. You can complete identity checks and addresses later from your profile or when a feature requires them.
              </div>
              <Field label="Government ID type" hint="Optional; requested when identity verification is needed.">
                <select value={data.idType} onChange={(event) => set('idType', event.target.value)} className="input-box">
                  <option value="">Add later</option>
                  {getCountryIdTypes(data.country).map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </Field>
              <Field label="Home address" hint="Optional.">
                <input autoComplete="street-address" value={data.address} onChange={(event) => set('address', event.target.value)} className="input-box" placeholder="Street, city and state" />
              </Field>
              <Field label="Company address" hint="Optional.">
                <input value={data.corporateAddress} onChange={(event) => set('corporateAddress', event.target.value)} className="input-box" placeholder="Registered or operating address" />
              </Field>
            </div>
          )}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-neutral-100 bg-white px-4 py-4 sm:px-6">
          <div>
            {step > 1 ? (
              <button type="button" onClick={() => setStep((current) => current - 1)} className="btn-secondary inline-flex items-center gap-1.5"><ChevronLeft size={15} /> Back</button>
            ) : (
              <button type="button" onClick={close} className="text-sm font-medium text-neutral-500 hover:text-ink">Finish later</button>
            )}
          </div>
          {step < finalStep ? (
            <button type="button" onClick={() => setStep((current) => current + 1)} disabled={step === 1 ? !profileValid : !businessValid} className="btn-primary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-40">
              Continue <ChevronRight size={15} />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button type="button" onClick={skipOptionalStep} disabled={saving || !profileValid || !businessValid} className="text-sm font-semibold text-neutral-600 hover:text-brand disabled:opacity-40">Do this later</button>
              <button type="button" onClick={finish} disabled={saving || !profileValid || !businessValid} className="btn-primary disabled:cursor-not-allowed disabled:opacity-40">{saving ? 'Saving…' : 'Finish setup'}</button>
            </div>
          )}
        </footer>
      </div>
    </div>
  )
}

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="block">
        <span className="label-above">{label}</span>
        {children}
      </label>
      {hint && <p className="mt-1.5 text-xs leading-5 text-neutral-500">{hint}</p>}
    </div>
  )
}

export function OnboardingBanner({ onResume }) {
  return (
    <div className="flex flex-col gap-3 border border-amber-200 bg-amber-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex items-start gap-3">
        <Building2 size={18} className="mt-0.5 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-semibold text-ink">Complete your workspace setup</p>
          <p className="text-xs leading-5 text-neutral-600">Add the remaining details when you are ready.</p>
        </div>
      </div>
      <button type="button" onClick={onResume} className="btn-primary w-full whitespace-nowrap text-xs sm:w-auto">Continue setup</button>
    </div>
  )
}
