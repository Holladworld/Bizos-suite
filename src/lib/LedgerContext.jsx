import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react'
import { recentTransactions, staffTransactions } from '../data/seed'
import { supabase } from './supabase'

const LedgerContext = createContext(null)
const nextTxnId = () => `TXN-${crypto.randomUUID()}`

function fromRow(row) {
  return {
    id: row.id,
    company_id: row.company_id,
    description: row.description,
    amount: Number(row.amount),
    date: row.entry_date,
    type: row.entry_type,
    category: row.category,
    receipt_url: row.receipt_path,
    reference: row.reference,
    correctionOf: row.correction_of,
    correctionType: row.correction_type,
    correctionReason: row.correction_reason,
    createdAt: new Date(row.created_at).getTime(),
    locked: row.locked,
  }
}

export function LedgerProvider({ children, demoMode = false, companyId = null, userId = null }) {
  const [transactions, setTransactions] = useState(() => demoMode
    ? [...recentTransactions, ...staffTransactions].map((t) => ({
        ...t, type: t.type || (t.amount >= 0 ? 'Income' : 'Expense'),
        createdAt: t.createdAt || new Date(`${t.date}T10:00:00Z`).getTime(),
        locked: t.locked ?? false,
      }))
    : [])
  const [ledgerLoading, setLedgerLoading] = useState(false)
  const [tasks, setTasks] = useState([])
  const [staff, setStaff] = useState([])
  const [docQueue, setDocQueue] = useState([])

  useEffect(() => {
    let active = true
    if (demoMode) return () => { active = false }
    if (!companyId) { setTransactions([]); setLedgerLoading(false); return () => { active = false } }
    setLedgerLoading(true)
    supabase.from('ledger_entries')
      .select('*').eq('company_id', companyId)
      .order('entry_date', { ascending: false }).order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('Ledger load failed:', error.message)
        setTransactions((data || []).map(fromRow))
        setLedgerLoading(false)
      })
    return () => { active = false }
  }, [companyId, demoMode])

  const addTransaction = useCallback(async (txn) => {
    if (demoMode) {
      const created = { ...txn, id: txn.id || nextTxnId(), createdAt: Date.now(),
        date: txn.date || new Date().toISOString().slice(0,10),
        type: txn.type || (txn.amount >= 0 ? 'Income' : 'Expense'), locked: false }
      setTransactions(prev => [created, ...prev])
      return created
    }
    if (!companyId || !userId) throw new Error('A signed-in company owner is required to save ledger entries')
    const row = {
      company_id: companyId, created_by: userId,
      description: String(txn.description || '').trim(),
      amount: Number(txn.amount),
      currency: txn.currency || 'NGN',
      category: txn.category || 'Other',
      entry_type: txn.type || (Number(txn.amount) >= 0 ? 'Income' : 'Expense'),
      entry_date: txn.date || new Date().toISOString().slice(0,10),
      receipt_path: txn.receipt_url || null,
      reference: txn.reference || null,
      correction_of: txn.correctionOf || null,
      correction_type: txn.correctionType || null,
      correction_reason: txn.correctionReason || null,
    }
    const { data, error } = await supabase.from('ledger_entries').insert(row).select('*').single()
    if (error) throw error
    const created = fromRow(data)
    setTransactions(prev => [created, ...prev])
    return created
  }, [companyId, userId, demoMode])

  const editTransaction = useCallback(async (id, patch) => {
    if (demoMode) {
      setTransactions(prev => prev.map(t => t.id === id && !t.locked && Date.now()-t.createdAt<=30*60*1000 ? {...t,...patch}:t))
      return
    }
    const update = {}
    if (patch.description !== undefined) update.description = String(patch.description).trim()
    if (patch.amount !== undefined) update.amount = Number(patch.amount)
    if (patch.date !== undefined) update.entry_date = patch.date
    if (patch.category !== undefined) update.category = patch.category
    if (patch.type !== undefined) update.entry_type = patch.type
    if (patch.receipt_url !== undefined) update.receipt_path = patch.receipt_url
    if (!companyId) throw new Error('Company context is unavailable')
    const { data, error } = await supabase.from('ledger_entries').update(update).eq('id',id).eq('company_id',companyId).select('*').maybeSingle()
    if (error) throw error
    if (!data) throw new Error('Entry could not be updated; it may be locked or outside the edit window')
    setTransactions(prev => prev.map(t => t.id===id ? fromRow(data):t))
  }, [companyId,demoMode])

  const deleteTransaction = useCallback(async (id) => {
    if (demoMode) {
      setTransactions(prev => prev.filter(t => t.id!==id || t.locked || Date.now()-t.createdAt>30*60*1000))
      return
    }
    if (!companyId) throw new Error('Company context is unavailable')
    const { data, error } = await supabase.from('ledger_entries').delete().eq('id',id).eq('company_id',companyId).select('id').maybeSingle()
    if (error) throw error
    if (!data) throw new Error('Entry could not be deleted; it may be locked or outside the edit window')
    setTransactions(prev => prev.filter(t=>t.id!==id))
  }, [companyId,demoMode])

  const postCorrection = useCallback(async (originalId, correction) => {
    if (demoMode) {
      const created = await addTransaction({
        description: correction.description, amount: correction.amount,
        date: correction.date, category: 'Other',
        type: correction.amount >= 0 ? 'Income' : 'Expense',
        reference: originalId, receipt_url: correction.receipt_url || null,
        correctionOf: originalId, correctionType: correction.correctionType,
        correctionReason: correction.correctionReason,
      })
      await lockTransaction(originalId)
      return created
    }
    const { data, error } = await supabase.rpc('post_ledger_correction', {
      p_original_id: originalId, p_amount: correction.amount,
      p_description: correction.description, p_correction_type: correction.correctionType,
      p_correction_reason: correction.correctionReason, p_entry_date: correction.date,
      p_receipt_path: correction.receipt_url || null,
    })
    if (error) throw error
    const row = Array.isArray(data) ? data[0] : data
    if (!row?.id) throw new Error('Correction was not saved')
    const created = fromRow(row)
    setTransactions(prev => [created, ...prev.map(t => t.id===originalId ? {...t,locked:true}:t)])
    return created
  }, [addTransaction, demoMode, lockTransaction])

  const lockTransaction = useCallback(async (id) => {
    if (demoMode) { setTransactions(prev=>prev.map(t=>t.id===id?{...t,locked:true}:t)); return }
    const { data, error } = await supabase.rpc('lock_ledger_entry',{p_entry_id:id})
    if (error || data !== true) throw error || new Error('Unable to lock the original ledger entry')
    setTransactions(prev=>prev.map(t=>t.id===id?{...t,locked:true}:t))
  }, [demoMode])

  const addStaff = useCallback((member) => setStaff(prev => [...prev,{...member,id:`S-${String(prev.length+1).padStart(2,'0')}`,status:'Active'}]),[])
  const removeStaff = useCallback((id) => setStaff(prev=>prev.filter(s=>s.id!==id)),[])
  const addTask = useCallback((task) => setTasks(prev=>[{...task,id:`TASK-${String(prev.length+1).padStart(2,'0')}`,status:'Pending'},...prev]),[])
  const setTaskStatus = useCallback((id,status) => setTasks(prev=>prev.map(t=>t.id===id?{...t,status}:t)),[])
  const deleteTask = useCallback((id) => setTasks(prev=>prev.filter(t=>t.id!==id)),[])
  const addDocument = useCallback((doc) => setDocQueue(prev=>[{...doc,id:`DOC-Q${String(prev.length+1).padStart(2,'0')}`,status:'Pending Review',uploadedAt:new Date().toISOString().slice(0,10),rejectReason:null},...prev]),[])
  const approveDocument = useCallback((id) => setDocQueue(prev=>prev.map(d=>d.id===id?{...d,status:'Approved',rejectReason:null}:d)),[])
  const rejectDocument = useCallback((id,reason) => setDocQueue(prev=>prev.map(d=>d.id===id?{...d,status:'Rejected',rejectReason:reason}:d)),[])

  const kpis = useMemo(() => {
    if (demoMode) return [
      {id:'income',label:'Income',value:45200000,delta:12},
      {id:'expenses',label:'Expenses',value:32100000,delta:5},
      {id:'profit',label:'Profit',value:13100000,delta:28},
    ]
    let income=0,expenses=0
    for(const t of transactions) { if(t.amount>=0) income+=t.amount; else expenses+=Math.abs(t.amount) }
    return [
      {id:'income',label:'Income',value:income,delta:0},
      {id:'expenses',label:'Expenses',value:expenses,delta:0},
      {id:'profit',label:'Profit',value:income-expenses,delta:0},
    ]
  },[transactions,demoMode])

  const value=useMemo(()=>({
    transactions,ledgerLoading,kpis,addTransaction,editTransaction,deleteTransaction,lockTransaction,postCorrection,
    tasks,addTask,setTaskStatus,deleteTask,staff,addStaff,removeStaff,docQueue,addDocument,approveDocument,rejectDocument,
  }),[transactions,ledgerLoading,kpis,addTransaction,editTransaction,deleteTransaction,lockTransaction,postCorrection,tasks,addTask,setTaskStatus,deleteTask,staff,addStaff,removeStaff,docQueue,addDocument,approveDocument,rejectDocument])

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>
}
export function useLedger() {
 const ctx=useContext(LedgerContext)
 if(!ctx) throw new Error('useLedger must be used within LedgerProvider')
 return ctx
}
