import { supabase } from './supabase'
import { getCountryDocumentsList } from '../data/country-documents'
import { SECTORS, SECTOR_DOCUMENTS } from '../data/sector-documents'

const CATEGORY_MAP = {
  1: 'corporate_structure',
  2: 'core_financials',
  3: 'team_human_capital',
  4: 'risk_compliance_esg',
  5: 'legal_protection',
  6: 'sector_specific',
}
const CATEGORY_LABELS = {
  corporate_structure: 'Corporate',
  core_financials: 'Financial',
  team_human_capital: 'Team',
  risk_compliance_esg: 'Risk',
  legal_protection: 'Legal',
  sector_specific: 'Sector-specific',
}
const EMPTY_BREAKDOWN = Object.fromEntries(Object.values(CATEGORY_MAP).map(key => [key, 0]))

const normalize = value => String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ')
function statusCredit(status) {
  const value = normalize(status)
  if (['verified', 'approved', 'accepted'].includes(value)) return 1
  if (['uploaded', 'awaiting', 'pending', 'pending review', 'draft pending review', 'submitted', 'under review'].includes(value)) return 0.5
  return 0
}

export function calculateScore(documents = [], requiredDocuments = null) {
  const uploaded = Array.isArray(documents) ? documents : []
  const required = Array.isArray(requiredDocuments) ? requiredDocuments : uploaded.map(doc => ({
    label: doc.document_name || doc.label || doc.name,
    category: Number(doc.category) || 0,
    critical: doc.is_critical === true,
  }))
  if (!required.length) return { overall: 0, ...EMPTY_BREAKDOWN }

  const byName = new Map()
  for (const doc of uploaded) {
    const key = normalize(doc.document_name || doc.label || doc.name)
    if (key) byName.set(key, doc)
  }

  let totalPoints = 0
  let totalWeight = 0
  const categoryPoints = {}
  const categoryWeights = {}
  for (const template of required) {
    const key = normalize(template.label || template.document_name || template.name)
    const document = byName.get(key)
    const weight = template.critical === true || template.is_critical === true ? 2 : 1
    const credit = document ? statusCredit(document.status) : 0
    const category = Number(template.category) || Number(document?.category) || 0
    totalPoints += credit * weight
    totalWeight += weight
    if (CATEGORY_MAP[category]) {
      categoryPoints[category] = (categoryPoints[category] || 0) + credit * weight
      categoryWeights[category] = (categoryWeights[category] || 0) + weight
    }
  }

  const breakdown = { ...EMPTY_BREAKDOWN }
  for (const [category, key] of Object.entries(CATEGORY_MAP)) {
    const weight = categoryWeights[category] || 0
    breakdown[key] = weight ? Math.round(categoryPoints[category] / weight * 100) : 0
  }
  return { overall: totalWeight ? Math.round(totalPoints / totalWeight * 100) : 0, ...breakdown }
}

function getRequiredDocuments(company) {
  const countryDocs = getCountryDocumentsList(company.country).filter(doc => Number(doc.category) !== 6)
  const industry = normalize(company.industry)
  const sector = SECTORS.find(item => normalize(item.id) === industry || normalize(item.label) === industry)
    || SECTORS.find(item => industry && (normalize(item.label).includes(industry) || industry.includes(normalize(item.label))))
  const sectorDocs = sector ? (SECTOR_DOCUMENTS[sector.id] || []).map(doc => ({
    ...doc, category: 6, label: doc.label, critical: doc.critical === true,
  })) : []
  return [...countryDocs, ...sectorDocs]
}

export async function recalculateScore(companyId) {
  if (!companyId) throw new Error('Company is required to calculate governance score')
  const { data: company, error: companyError } = await supabase
    .from('companies').select('country,industry').eq('id', companyId).single()
  if (companyError) throw companyError
  const { data: docs, error: docsError } = await supabase
    .from('governance_documents')
    .select('document_name,status,category,is_critical')
    .eq('company_id', companyId)
  if (docsError) throw docsError

  const required = getRequiredDocuments(company)
  const score = calculateScore(docs || [], required)
  const { error: updateError } = await supabase
    .from('companies')
    .update({ governance_score: score.overall })
    .eq('id', companyId)
  if (updateError) throw updateError
  return score
}

export function getScoreLabel(score) {
  if (score >= 70) return 'Venture-Grade'
  if (score >= 41) return 'Building'
  return 'Early Stage'
}
export function getScoreColor(score) {
  if (score >= 70) return { bar: 'bg-emerald-500', text: 'text-emerald-700' }
  if (score >= 41) return { bar: 'bg-amber-500', text: 'text-amber-700' }
  return { bar: 'bg-rose-500', text: 'text-rose-700' }
}
export { CATEGORY_LABELS }
