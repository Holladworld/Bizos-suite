// src/components/DocumentLimitBanner.jsx
// Shows document usage and upgrade prompt

import React from 'react'
import { FileText, AlertTriangle, Crown, ArrowRight } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { getDocumentUsage, getUpgradePrompt } from '../lib/documentLimits'
import { useState, useEffect } from 'react'

export default function DocumentLimitBanner({ onUpgrade }) {
  const { company } = useAuth()
  const [usage, setUsage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [prompt, setPrompt] = useState(null)

  useEffect(() => {
    const loadUsage = async () => {
      if (!company?.id) {
        setLoading(false)
        return
      }
      
      const planId = company.subscription_tier || 'seed'
      const country = company.country || 'Nigeria'
      
      const data = await getDocumentUsage(company.id, planId, country)
      setUsage(data)
      
      const upgradePrompt = getUpgradePrompt(data, planId)
      setPrompt(upgradePrompt)
      setLoading(false)
    }
    
    loadUsage()
  }, [company])

  if (loading) return null
  
  // Don't show if unlimited or not at limit
  if (usage?.isUnlimited || !usage?.isAtLimit) return null

  return (
    <div className="border border-amber-200 bg-amber-50 px-5 py-4 flex items-center justify-between gap-4 rounded-lg animate-fade-in">
      <div className="flex items-center gap-3">
        <AlertTriangle size={18} className="text-amber-600 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-ink">
            Document Limit Reached
          </p>
          <p className="text-xs text-muted">
            You've used {usage.used} of {usage.limit} documents. 
            {prompt && (
              <span className="text-amber-700 font-medium">
                Upgrade to {prompt.nextPlan.charAt(0).toUpperCase() + prompt.nextPlan.slice(1)} for more.
              </span>
            )}
          </p>
        </div>
      </div>
      {prompt && (
        <button 
          onClick={onUpgrade}
          className="btn-primary text-xs flex items-center gap-1.5 shrink-0"
        >
          <Crown size={13} /> Upgrade Now <ArrowRight size={12} />
        </button>
      )}
    </div>
  )
}