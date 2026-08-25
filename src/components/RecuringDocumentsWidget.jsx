// src/components/RecurringDocumentsWidget.jsx
// Shows recurring documents that need attention

import React, { useState, useEffect } from 'react'
import { Calendar, Clock, AlertCircle, CheckCircle, ChevronRight } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { documentsApi } from '../lib/api'
import { getPendingRecurringDocuments } from '../data/recurring-documents'
import { Card, Badge } from '../components/ui'

export default function RecurringDocumentsWidget({ onNavigate }) {
  const { company } = useAuth()
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadPending = async () => {
      if (!company?.id) {
        setLoading(false)
        return
      }
      
      const { data } = await documentsApi.list(company.id)
      if (data) {
        const pendingDocs = getPendingRecurringDocuments(data)
        setPending(pendingDocs)
      }
      setLoading(false)
    }
    
    loadPending()
  }, [company])

  if (loading) return null
  if (pending.length === 0) return null

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high': return 'text-rose-600 bg-rose-50 border-rose-200'
      case 'medium': return 'text-amber-600 bg-amber-50 border-amber-200'
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200'
      default: return 'text-neutral-600 bg-neutral-50 border-neutral-200'
    }
  }

  const getFrequencyLabel = (frequency) => {
    switch (frequency) {
      case 'one-time': return 'Required'
      case 'yearly': return 'Yearly'
      case 'quarterly': return 'Quarterly'
      case 'monthly': return 'Monthly'
      case 'weekly': return 'Weekly'
      default: return frequency
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar size={16} className="text-brand" />
          <h3 className="text-sm font-semibold text-ink">Documents Needing Attention</h3>
          <Badge variant="error" size="sm">{pending.length}</Badge>
        </div>
        <button 
          onClick={() => onNavigate?.('legal')}
          className="text-xs text-brand hover:text-brand-dark flex items-center gap-1"
        >
          View All <ChevronRight size={12} />
        </button>
      </div>

      <div className="space-y-2.5">
        {pending.slice(0, 5).map((doc) => (
          <div 
            key={doc.id}
            className={`flex items-center justify-between p-3 border rounded-lg ${getUrgencyColor(doc.urgency)}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="shrink-0">
                {doc.status === 'missing' ? (
                  <AlertCircle size={14} className="text-current" />
                ) : (
                  <Clock size={14} className="text-current" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{doc.label}</p>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span>{doc.message}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider">
                    {getFrequencyLabel(doc.frequency)}
                  </span>
                </div>
              </div>
            </div>
            <button 
              onClick={() => onNavigate?.('legal')}
              className="btn-secondary text-xs px-3 py-1 shrink-0"
            >
              Upload
            </button>
          </div>
        ))}
      </div>
    </Card>
  )
}