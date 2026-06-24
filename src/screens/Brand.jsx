import { useState } from 'react'
import { Image, Palette, Eye, EyeOff, AlertTriangle, Check } from 'lucide-react'

export default function Brand({ companyName, isPublic, onTogglePublic }) {
  const [logo, setLogo] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#5D2A86')
  const [saved, setSaved] = useState(false)
  const [listing, setListing] = useState(isPublic ? 'public' : 'private')

  const handleListingChange = (val) => {
    setListing(val)
    onTogglePublic?.(val === 'public')
  }

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)
  }

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Brand</h1>
          <p className="text-sm text-muted mt-1">Customize your workspace branding and directory visibility.</p>
        </div>
        {saved && <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><Check size={14} /> Brand settings saved</span>}
      </div>

      {/* Logo upload */}
      <div className="surface p-7 max-w-2xl space-y-5">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2"><Image size={15} /> Company Logo</h3>
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 border border-neutral-200 bg-neutral-50 flex items-center justify-center">
            {logo ? <img src={logo} alt="Logo" className="w-full h-full object-contain" /> : <Image size={20} className="text-neutral-300" />}
          </div>
          <div className="flex-1">
            <input type="text" value={logo} onChange={(e) => setLogo(e.target.value)} className="input-flat" placeholder="Paste image URL (https://...)" />
            <p className="text-[11px] text-muted mt-1.5">PNG or SVG recommended. Max 1MB.</p>
          </div>
        </div>
      </div>

      {/* Brand colors */}
      <div className="surface p-7 max-w-2xl space-y-5">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2"><Palette size={15} /> Brand Colors</h3>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="label-above">Primary Color</label>
            <div className="flex gap-2">
              <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-12 h-9 border border-neutral-200 cursor-pointer" />
              <input type="text" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="input-flat font-mono" />
            </div>
          </div>
        </div>
        <button onClick={save} className="btn-primary">Save Brand Settings</button>
      </div>

      {/* Directory listing toggle */}
      <div className="surface p-7 max-w-2xl space-y-5">
        <h3 className="text-sm font-semibold text-ink">Directory Listing</h3>
        <p className="text-xs text-muted">Control whether your company appears publicly on the Bizos Discover directory.</p>
        <div className="flex gap-3">
          <button
            onClick={() => handleListingChange('private')}
            className={`flex-1 flex items-center gap-2 px-4 py-3 text-sm font-semibold border transition-colors ${
              listing === 'private' ? 'border-brand bg-brand-soft text-brand' : 'border-neutral-200 text-neutral-500 hover:text-ink'
            }`}
          >
            <EyeOff size={15} /> Private
          </button>
          <button
            onClick={() => handleListingChange('public')}
            className={`flex-1 flex items-center gap-2 px-4 py-3 text-sm font-semibold border transition-colors ${
              listing === 'public' ? 'border-brand bg-brand-soft text-brand' : 'border-neutral-200 text-neutral-500 hover:text-ink'
            }`}
          >
            <Eye size={15} /> Public
          </button>
        </div>
        {listing === 'public' && (
          <div className="border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-2.5 animate-fade-in">
            <AlertTriangle size={15} className="text-amber-600 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-800">
              Making your company public will show your name, industry, country, and governance score to all visitors. Sensitive documents remain gated behind access requests.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
