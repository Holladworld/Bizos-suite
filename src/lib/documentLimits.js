// src/lib/documentLimits.js
// Document limit checking utility

import { supabase } from './supabase'
import { 
  getDocumentLimit, 
  getPlan, 
  hasSectorAccess, 
  hasVideoUpload, 
  hasDiscoverListing, 
  isWhiteGlove,
  getPlans,
} from '../data/pricing'

/**
 * Get count of uploaded documents for a company
 */
export async function getDocumentCount(companyId) {
  try {
    const { data, error } = await supabase
      .from('governance_documents')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .in('status', ['uploaded', 'pending', 'awaiting', 'verified'])

    if (error) return 0
    return data?.length || 0
  } catch (error) {
    console.error('Error getting document count:', error)
    return 0
  }
}

/**
 * Get total document count including missing
 */
export async function getTotalDocumentCount(companyId) {
  try {
    const { data, error } = await supabase
      .from('governance_documents')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', companyId)

    if (error) return 0
    return data?.length || 0
  } catch (error) {
    console.error('Error getting total document count:', error)
    return 0
  }
}

/**
 * Check if company can upload more documents
 */
export async function canUploadDocument(companyId, planId, country = 'Nigeria') {
  // ✅ Safety check - if planId is undefined, default to 'seed'
  const safePlanId = planId || 'seed'
  const limit = getDocumentLimit(safePlanId, country)
  const count = await getDocumentCount(companyId)
  
  // ✅ Handle Infinity correctly
  const isUnlimited = limit === Infinity || limit === 'Infinity'
  const numericLimit = isUnlimited ? Infinity : Number(limit)
  
  return {
    allowed: isUnlimited ? true : count < numericLimit,
    limit: numericLimit,
    used: count,
    remaining: isUnlimited ? 'Unlimited' : Math.max(0, numericLimit - count),
    isFreePlan: numericLimit === 3,
    isSeedPlan: numericLimit === 24,
    isUnlimited: isUnlimited,
  }
}

/**
 * Get document usage status
 */
export async function getDocumentUsage(companyId, planId, country = 'Nigeria') {
  // ✅ Safety check - if planId is undefined, default to 'seed'
  const safePlanId = planId || 'seed'
  const limit = getDocumentLimit(safePlanId, country)
  const count = await getDocumentCount(companyId)
  
  const isUnlimited = limit === Infinity || limit === 'Infinity'
  const numericLimit = isUnlimited ? Infinity : Number(limit)
  
  return {
    limit: isUnlimited ? 'Unlimited' : numericLimit,
    used: count,
    remaining: isUnlimited ? 'Unlimited' : Math.max(0, numericLimit - count),
    percentUsed: !isUnlimited && numericLimit > 0 ? Math.min(100, Math.round((count / numericLimit) * 100)) : 0,
    isAtLimit: !isUnlimited && count >= numericLimit,
    isUnlimited: isUnlimited,
    planId: safePlanId,
  }
}

/**
 * ✅ NEW: Get upgrade prompt based on document usage
 */
export function getUpgradePrompt(usage, currentPlan) {
  if (usage.isUnlimited) return null
  if (!usage.isAtLimit) return null
  
  // Determine next plan
  const planMap = {
    'free': { next: 'seed', label: 'Seed', price: '₦15,000' },
    'seed': { next: 'growth', label: 'Growth', price: '₦45,000' },
    'growth': { next: 'enterprise', label: 'Enterprise', price: '₦150,000' },
  }
  
  const current = planMap[currentPlan]
  if (!current) return null
  
  return {
    message: `You've reached your ${usage.limit} document limit. Upgrade to ${current.label} for more.`,
    nextPlan: current.next,
    nextPlanLabel: current.label,
    nextPlanPrice: current.price,
    currentPlan,
    used: usage.used,
    limit: usage.limit,
  }
}

/**
 * Get plan details with document limit info
 */
export async function getPlanWithUsage(companyId, planId, country = 'Nigeria') {
  const safePlanId = planId || 'seed'
  const plan = getPlan(safePlanId, country)
  const usage = await getDocumentUsage(companyId, safePlanId, country)
  
  return {
    ...plan,
    usage,
  }
}

/**
 * Check if user can access sector documents
 */
export function canAccessSectorDocs(planId, country = 'Nigeria') {
  const safePlanId = planId || 'seed'
  return hasSectorAccess(safePlanId, country)
}

/**
 * Check if user can upload video
 */
export function canUploadVideo(planId, country = 'Nigeria') {
  const safePlanId = planId || 'seed'
  return hasVideoUpload(safePlanId, country)
}

/**
 * Check if user can be listed on Discover
 */
export function canBeListedOnDiscover(planId, country = 'Nigeria') {
  const safePlanId = planId || 'seed'
  return hasDiscoverListing(safePlanId, country)
}

/**
 * Check if user has white-glove service
 */
export function isWhiteGlove(planId, country = 'Nigeria') {
  const safePlanId = planId || 'seed'
  return isWhiteGlove(safePlanId, country)
}

/**
 * ✅ NEW: Get all available plans with their limits
 */
export function getAllPlansWithLimits(country = 'Nigeria') {
  const plans = getPlans(country)
  return plans.map(plan => ({
    ...plan,
    documentLimit: plan.documentLimit === Infinity ? 'Unlimited' : plan.documentLimit,
  }))
}

export default {
  getDocumentCount,
  getTotalDocumentCount,
  canUploadDocument,
  getDocumentUsage,
  getUpgradePrompt,
  getPlanWithUsage,
  canAccessSectorDocs,
  canUploadVideo,
  canBeListedOnDiscover,
  isWhiteGlove,
  getAllPlansWithLimits,
}