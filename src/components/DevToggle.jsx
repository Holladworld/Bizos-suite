import { Terminal, Eye } from 'lucide-react'

const VIEWS = [
  { id: 'login', label: 'Login Page' },
  { id: 'admin', label: 'Company Dashboard' },
  { id: 'staff', label: 'Staff Dashboard' },
  { id: 'platform', label: 'Platform Admin' },
  { id: 'discover', label: 'Discover' },
]

export default function DevToggle({ activeView, onToggle, onDemo }) {
  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-devbar text-gray-100">
      <div className="flex items-center justify-between px-4 h-9">
        <div className="flex items-center gap-2 text-xs font-mono text-gray-400">
          <Terminal size={13} />
          <span>DEV&nbsp;TOGGLE&nbsp;VIEW:</span>
        </div>
        <div className="flex items-center gap-1.5">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              onClick={() => onToggle(v.id)}
              className={`text-xs font-semibold px-3 py-1 transition-colors ${
                activeView === v.id
                  ? 'bg-brand text-white'
                  : 'bg-devbarLight text-gray-200 hover:bg-gray-600'
              }`}
            >
              {v.label}
            </button>
          ))}
          {onDemo && (
            <button
              onClick={onDemo}
              className="text-xs font-semibold px-3 py-1 transition-colors bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1.5"
            >
              <Eye size={12} /> View Live Demo
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
