import { useState, useEffect, useRef } from 'react'
import { CheckCircle2, AlertTriangle, Upload, Lock, Pencil, Trash2, Plus, BookOpen, FileText, ClipboardList, ExternalLink } from 'lucide-react'
import { useLedger } from '../lib/LedgerContext'
import { categories, docCategories } from '../data/seed'
import { formatCurrency, formatDate } from '../lib/format'
import LedgerOverlay from '../components/LedgerOverlay'
import { documentsApi } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../lib/ToastContext'
import { getSignedUrlByPath } from '../lib/storage'

const TIME_WINDOW_MS = 30 * 60 * 1000

const TABS = [
  { id: 'ledger', label: 'Ledger Entries', icon: BookOpen },
  { id: 'docs', label: 'Document Upload Queue', icon: FileText },
  { id: 'tasks', label: 'Compliance Tasks', icon: ClipboardList },
]

export default function StaffWorkspace() {
  const [tab, setTab] = useState('ledger')

  return (
    <div className="p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Staff Workspace</h1>
        <p className="text-sm text-muted mt-1">Ledger entries, document queue, and compliance tasks.</p>
      </div>

      <div className="flex border-b border-neutral-200">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-2 px-5 py-3 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand ${
                active ? 'text-brand' : 'text-neutral-400 hover:text-neutral-600'
              }`}
            >
              <Icon size={15} />
              {t.label}
              {active && <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-brand" />}
            </button>
          )
        })}
      </div>

      {tab === 'ledger' && <LedgerTab />}
      {tab === 'docs' && <DocsTab />}
      {tab === 'tasks' && <TasksTab isAdmin={false} />}
    </div>
  )
}

/* ----------------------------- Tab 1: Ledger ----------------------------- */

function LedgerTab({ currency = 'NGN', dateFormat = 'DD/MM/YYYY' }) {
  const { transactions, addTransaction, editTransaction, deleteTransaction, lockTransaction } = useLedger()
  const [type, setType] = useState('income')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(categories[0])
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [description, setDescription] = useState('')
  const [reference, setReference] = useState('')
  const [savedFlash, setSavedFlash] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [ledgerOpen, setLedgerOpen] = useState(false)

  const reset = () => {
    setType('income'); setAmount(''); setCategory(categories[0])
    setDate(new Date().toISOString().slice(0, 10)); setDescription(''); setReference('')
  }

  const save = (e) => {
    e.preventDefault()
    const amt = Number(amount)
    if (!amount || isNaN(amt) || !description) return
    addTransaction({
      type: type === 'income' ? 'Income' : 'Expense',
      amount: type === 'income' ? Math.abs(amt) : -Math.abs(amt),
      description,
      date,
      category,
      reference,
    })
    reset()
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 2200)
  }

  const staffRows = transactions.slice(0, 8)

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="surface p-7">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-base font-semibold text-ink">Add Transaction</h3>
          {savedFlash && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 animate-fade-in">
              <CheckCircle2 size={14} /> Transaction saved
            </span>
          )}
        </div>

        <fieldset className="mb-6">
          <legend className="label-above">Type</legend>
          <div className="flex gap-6">
            {['income', 'expense'].map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm text-ink cursor-pointer capitalize">
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="accent-brand" />
                {t === 'income' ? 'Income' : 'Expense'}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <label className="label-above">Amount (₦)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="input-flat font-mono" placeholder="0" min="0" />
          </div>
          <div>
            <label className="label-above">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-flat">
              {categories.map((c) => (<option key={c}>{c}</option>))}
            </select>
          </div>
          <div>
            <label className="label-above">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-flat font-mono" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-5">
          <div>
            <label className="label-above">Description</label>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="input-flat" placeholder="e.g. Software subscription" />
          </div>
          <div>
            <label className="label-above">Reference number</label>
            <input type="text" value={reference} onChange={(e) => setReference(e.target.value)} className="input-flat font-mono" placeholder="REF-0000" />
          </div>
        </div>

        <div className="flex gap-3 mt-7">
          <button type="button" onClick={reset} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">Save Transaction</button>
        </div>
      </form>

      <ImmutableTransactionsTable
        rows={staffRows}
        onViewAll={() => setLedgerOpen(true)}
        editingId={editingId}
        setEditingId={setEditingId}
        editTransaction={editTransaction}
        deleteTransaction={deleteTransaction}
        lockTransaction={lockTransaction}
        currency={currency}
        dateFormat={dateFormat}
      />

      <LedgerOverlay open={ledgerOpen} onClose={() => setLedgerOpen(false)} role="staff" currency={currency} dateFormat={dateFormat} />
    </div>
  )
}

/* ----------------------- 30-Min Immutable Vault Table --------------------- */

function remainingMs(createdAt, locked) {
  if (locked) return 0
  return Math.max(0, TIME_WINDOW_MS - (Date.now() - createdAt))
}

function fmtCountdown(ms) {
  const total = Math.ceil(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function ImmutableTransactionsTable({ rows, onViewAll, editingId, setEditingId, editTransaction, deleteTransaction, lockTransaction, currency = 'NGN', dateFormat = 'DD/MM/YYYY' }) {
  // re-render every second for the countdown
  const [, force] = useState(0)
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="surface">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <h3 className="text-sm font-semibold text-ink">My Recent Transactions</h3>
        <button onClick={onViewAll} className="link-secondary">View All</button>
      </div>
      <div className="divide-y divide-neutral-200">
        {rows.map((t) => {
          const rem = remainingMs(t.createdAt, t.locked)
          const editable = rem > 0 && !t.locked
          return (
            <div key={t.id} className="px-6 py-4 grid grid-cols-12 gap-3 items-center text-sm">
              <div className="col-span-3">
                <p className="text-ink">{t.description}</p>
                <p className="font-mono text-[11px] text-neutral-500 mt-0.5">{t.id}</p>
              </div>
              <div className="col-span-2 font-mono text-xs text-neutral-600">{formatDate(t.date, dateFormat)}</div>
              <div className={`col-span-3 font-mono text-xs ${t.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {formatCurrency(t.amount, currency)}
              </div>
              <div className="col-span-2 flex items-center gap-2">
                {editable ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-amber-300 bg-amber-50 text-amber-700 text-[10px] font-mono">
                    <Clock /> {fmtCountdown(rem)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-neutral-400 text-[11px]">
                    <Lock size={11} /> Locked
                  </span>
                )}
              </div>
              <div className="col-span-2 flex justify-end gap-2">
                {editable ? (
                  <>
                    <button onClick={() => setEditingId(editingId === t.id ? null : t.id)} className="text-neutral-400 hover:text-brand" aria-label="Edit">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => deleteTransaction(t.id)} className="text-neutral-400 hover:text-rose-600" aria-label="Delete">
                      <Trash2 size={14} />
                    </button>
                    <button onClick={() => lockTransaction(t.id)} className="text-neutral-400 hover:text-ink" aria-label="Lock now">
                      <Lock size={14} />
                    </button>
                  </>
                ) : (
                  <Lock size={14} className="text-neutral-300" />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Clock() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

/* ----------------------------- Tab 2: Docs ------------------------------ */

function DocsTab() {
  const { docQueue, addDocument } = useLedger()
  const [category, setCategory] = useState(docCategories[0])
  const [fileName, setFileName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [signedUrls, setSignedUrls] = useState({})
  const fileInputRef = useRef(null)
  const { user, profile, company } = useAuth()
  const { toast } = useToast()

  useEffect(() => {
    if (!company?.id) return
    let mounted = true
    ;(async () => {
      const { data } = await documentsApi.list(company.id)
      if (!mounted || !data) return
      const urls = {}
      for (const doc of data) {
        if (doc.file_url) {
          try {
            const url = await getSignedUrlByPath(doc.file_url, 60)
            if (url) urls[doc.id] = url
          } catch {}
        }
      }
      if (mounted) setSignedUrls(urls)
    })()
    return () => { mounted = false }
  }, [company?.id])

  const handleUpload = async (e) => {
    e.preventDefault()
    const name = fileName.trim()
    if (!name) return
    if (!company?.id) {
      addDocument({ name, category, uploadedBy: profile?.full_name || 'Staff' })
      setFileName('')
      return
    }
    setUploading(true)
    try {
      const file = fileInputRef.current?.files?.[0]
      const { data, error } = await documentsApi.upload(file || new File([], name), {
        company_id: company.id,
        label: name,
        category: 1,
        uploaded_by: profile?.full_name || 'Staff',
      })
      if (error) {
        toast('Upload failed: ' + error, 'error')
      } else {
        addDocument({ name, category, uploadedBy: profile?.full_name || 'Staff' })
        if (data?.file_url) {
          try {
            const url = await getSignedUrlByPath(data.file_url, 60)
            if (url) setSignedUrls((prev) => ({ ...prev, [data.id]: url }))
          } catch {}
        }
        toast('Document uploaded successfully.', 'success')
      }
    } catch (err) {
      toast('Upload failed: ' + (err.message || 'Unknown error'), 'error')
    } finally {
      setUploading(false)
      setFileName('')
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleUpload} className="surface p-7">
        <h3 className="text-base font-semibold text-ink mb-6">Upload Document</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <label className="label-above">Document Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-flat">
              {docCategories.map((c) => (<option key={c}>{c}</option>))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-above">File (PDF, DOCX, XLSX)</label>
            <div className="flex gap-3">
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                className="input-flat"
                accept=".pdf,.docx,.xlsx,.png,.jpg"
              />
              <button type="submit" className="btn-primary text-xs flex items-center gap-1.5 shrink-0" disabled={uploading}>
                <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <div className="surface">
        <div className="px-6 py-4 border-b border-neutral-200">
          <h3 className="text-sm font-semibold text-ink">Upload Queue</h3>
          <p className="text-xs text-muted mt-0.5">Documents pending Super Admin review.</p>
        </div>
        <div className="divide-y divide-neutral-200">
          {docQueue.map((d) => (
            <div key={d.id} className="px-6 py-4 grid grid-cols-12 gap-3 items-center text-sm">
              <div className="col-span-4">
                <p className="text-ink">{d.name}</p>
                <p className="font-mono text-[11px] text-neutral-500 mt-0.5">{d.id}</p>
                {signedUrls[d.id] && (
                  <a href={signedUrls[d.id]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-brand hover:text-brand-dark mt-1">
                    <ExternalLink size={10} /> View file
                  </a>
                )}
              </div>
              <div className="col-span-3 text-xs text-neutral-600">{d.category}</div>
              <div className="col-span-2 font-mono text-xs text-neutral-600">{formatDate(d.uploadedAt)}</div>
              <div className="col-span-3 flex justify-end">
                <DocStatusBadge status={d.status} reason={d.rejectReason} />
              </div>
            </div>
          ))}
          {docQueue.length === 0 && (
            <div className="px-6 py-10 text-center text-sm text-muted">No documents in queue.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function DocStatusBadge({ status, reason }) {
  const map = {
    'Pending Review': 'border-amber-300 text-amber-700 bg-amber-50',
    Approved: 'border-emerald-300 text-emerald-700 bg-emerald-50',
    Rejected: 'border-rose-300 text-rose-700 bg-rose-50',
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border ${map[status] || ''}`} title={reason}>
      {status}
    </span>
  )
}

/* ----------------------------- Tab 3: Tasks ----------------------------- */

export function TasksTab({ isAdmin }) {
  const { tasks, addTask, setTaskStatus, deleteTask, staff } = useLedger()
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [assignee, setAssignee] = useState(staff[0]?.name || '')

  const create = (e) => {
    e.preventDefault()
    if (!title) return
    addTask({ title, description, dueDate, assignee })
    setTitle(''); setDescription(''); setDueDate(''); setShowForm(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-ink">Compliance Tasks</h3>
          <p className="text-xs text-muted mt-0.5">Tasks assigned to you by the Super Admin.</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowForm((s) => !s)} className="btn-primary text-xs flex items-center gap-1.5">
            <Plus size={14} /> New Task
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form onSubmit={create} className="surface p-6 space-y-5 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="label-above">Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-flat" placeholder="Task title" />
            </div>
            <div>
              <label className="label-above">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="input-flat font-mono" />
            </div>
          </div>
          <div>
            <label className="label-above">Description</label>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="input-flat" placeholder="Task description" />
          </div>
          <div>
            <label className="label-above">Assignee</label>
            <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="input-flat">
              <option value="">Select staff member…</option>
              {staff.map((s) => (<option key={s.id} value={s.name}>{s.name} — {s.role}</option>))}
            </select>
            {staff.length === 0 && <p className="text-xs text-rose-600 mt-1">No staff members. Add a staff member first.</p>}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Task</button>
          </div>
        </form>
      )}

      <div className="surface divide-y divide-neutral-200">
        {tasks.map((task) => (
          <div key={task.id} className="px-6 py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <p className="text-sm font-medium text-ink">{task.title}</p>
                <p className="text-xs text-muted mt-1">{task.description}</p>
                <div className="flex items-center gap-4 mt-2 text-[11px] text-neutral-500">
                  <span className="font-mono">{task.id}</span>
                  <span>Assignee: {task.assignee}</span>
                  <span className="font-mono">Due: {task.dueDate ? formatDate(task.dueDate) : '—'}</span>
                </div>
              </div>
              <TaskStatusBadge status={task.status} />
            </div>
            <div className="flex gap-2 mt-3">
              {task.status !== 'Completed' && (
                <button
                  onClick={() => setTaskStatus(task.id, task.status === 'Pending' ? 'In Progress' : 'Completed')}
                  className="btn-ghost text-xs"
                >
                  {task.status === 'Pending' ? 'Mark In Progress' : 'Mark Completed'}
                </button>
              )}
              {isAdmin && (
                <>
                  {task.status === 'Completed' && (
                    <button onClick={() => setTaskStatus(task.id, 'Pending')} className="btn-ghost text-xs">Reopen</button>
                  )}
                  <button onClick={() => deleteTask(task.id)} className="text-neutral-400 hover:text-rose-600 text-xs px-2">Delete</button>
                </>
              )}
            </div>
          </div>
        ))}
        {tasks.length === 0 && (
          <div className="px-6 py-10 text-center text-sm text-muted">No compliance tasks assigned.</div>
        )}
      </div>
    </div>
  )
}

function TaskStatusBadge({ status }) {
  const map = {
    Pending: 'border-neutral-300 text-neutral-600 bg-neutral-50',
    'In Progress': 'border-amber-300 text-amber-700 bg-amber-50',
    Completed: 'border-emerald-300 text-emerald-700 bg-emerald-50',
  }
  return <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border ${map[status] || ''}`}>{status}</span>
}
