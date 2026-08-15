export default function DevPreviewBar({ currentView, onSwitchView }) {
  const tabs = [
    { id: 'landing', label: 'Landing Page' },
    { id: 'login', label: 'Login Page' },
    { id: 'admin', label: 'Founder Dashboard' },
    { id: 'staff', label: 'Staff Dashboard' },
    { id: 'platform', label: 'Platform Admin' },
    { id: 'agent-projects', label: 'Agent Dashboard' },
    { id: 'messages', label: 'Messages (Chat)' },
    { id: 'demo', label: 'View Live Demo' },
  ]

  return (
    <div className="h-9 shrink-0 bg-ink text-white flex items-center justify-between px-4 text-xs z-[100] relative">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-semibold text-amber-400 tracking-wide shrink-0">DEV PREVIEW</span>
        <span className="text-neutral-500 shrink-0 hidden sm:inline">|</span>
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => onSwitchView(t.id)}
              className={`px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                currentView === t.id ? 'bg-amber-400 text-ink' : 'text-neutral-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <span className="text-neutral-500 text-[10px] hidden md:inline shrink-0 ml-4">Bizos Suite — Dev Mode</span>
    </div>
  )
}
