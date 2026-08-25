// src/data/recurring-documents.js
// Complete document frequency tracking - Core + Sector + Recurring

export const RECURRING_DOCUMENTS = {
  // ============================================================
  // ONE-TIME DOCUMENTS (Never need updating)
  // ============================================================

  // Category 1: Corporate & Structure
  'cac-cert': { frequency: 'one-time', label: 'CAC Incorporation Certificate', category: 1, critical: true },
  'memart': { frequency: 'one-time', label: 'Memorandum & Articles of Association', category: 1, critical: true },
  'status-report': { frequency: 'one-time', label: 'CAC Status Report / Form CAC 1.1', category: 1, critical: false },
  'share-cert': { frequency: 'one-time', label: 'Share Certificates Issued', category: 1, critical: false },
  'commencement': { frequency: 'one-time', label: 'Notice of Commencement of Business', category: 1, critical: false },

  // Category 2: Core Financials & Tax
  'tin-letter': { frequency: 'one-time', label: 'TIN Designation Letter', category: 2, critical: true },
  'vat-reg': { frequency: 'one-time', label: 'VAT Registration Certificate', category: 2, critical: false },

  // Category 3: Team & Human Capital
  'founder-agmt': { frequency: 'one-time', label: 'Founders Accord & Reverse Vesting', category: 3, critical: true },
  'ip-assign': { frequency: 'one-time', label: 'IP Assignment & Proprietary Inventions', category: 3, critical: true },
  'emp-contract': { frequency: 'one-time', label: 'Standard Employment Agreement Template', category: 3, critical: false },

  // Category 4: Risk, Compliance & ESG
  'board-res': { frequency: 'one-time', label: 'Board Resolutions Log', category: 4, critical: false },
  'ndas': { frequency: 'one-time', label: 'Mutual & Unilateral NDA Templates', category: 4, critical: false },
  'data-privacy': { frequency: 'one-time', label: 'NDPR / Data Protection Privacy Policy', category: 4, critical: false },
  'insurance': { frequency: 'one-time', label: 'Keyperson / Commercial Liability Policy', category: 4, critical: false },
  'risk-assessment': { frequency: 'one-time', label: 'Risk Assessment & Management Policy', category: 4, critical: false },

  // Category 5: Legal & Protection
  'trademark': { frequency: 'one-time', label: 'Brand Trademark Registration Filing', category: 5, critical: false },
  'service-agmt': { frequency: 'one-time', label: 'Master Services Agreement (MSA)', category: 5, critical: false },
  'sla-template': { frequency: 'one-time', label: 'SLA / Customer Terms of Service', category: 5, critical: false },
  'shareholders-agmt': { frequency: 'one-time', label: 'Shareholders Agreement', category: 5, critical: true },
  'dpa': { frequency: 'one-time', label: 'Data Processing Agreement (DPA)', category: 5, critical: false },

  // ============================================================
  // YEARLY DOCUMENTS (Must be updated annually)
  // ============================================================

  // Category 2: Core Financials & Tax
  'tax-clearance': { frequency: 'yearly', label: 'Tax Clearance Certificate (TCC)', category: 2, critical: false, month: 3 },
  'scuml-cert': { frequency: 'yearly', label: 'SCUML Clearance Certificate', category: 2, critical: true, month: 12 },
  'audit-current': { frequency: 'yearly', label: 'Audited Financial Statements (Current Year)', category: 2, critical: false, month: 12 },
  'bank-statement': { frequency: 'monthly', label: 'Bank Statement (6 months)', category: 2, critical: false },

  // Category 1: Corporate & Structure
  'annual-return': { frequency: 'yearly', label: 'Annual Return Filing (CAC)', category: 1, critical: false, month: 6 },

  // Category 3: Team & Human Capital
  'pencom': { frequency: 'yearly', label: 'PenCom Compliance Certificate', category: 3, critical: false, month: 6 },
  'itf-cert': { frequency: 'yearly', label: 'ITF Compliance Certificate', category: 3, critical: false, month: 6 },
  'nsitf': { frequency: 'yearly', label: 'NSITF Compliance Certificate', category: 3, critical: false, month: 6 },

  // ============================================================
  // QUARTERLY DOCUMENTS
  // ============================================================
  'tax-filing': { frequency: 'quarterly', label: 'Tax Filing', category: 2, critical: false },

  // ============================================================
  // MONTHLY DOCUMENTS
  // ============================================================
  'invoices': { frequency: 'monthly', label: 'Invoices', category: 2, critical: false },
  'receipts': { frequency: 'weekly', label: 'Receipts', category: 2, critical: false },

  // ============================================================
  // SECTOR-SPECIFIC DOCUMENTS (Growth+ only)
  // ============================================================

  // ----- Oil & Gas -----
  'dpr-license': { frequency: 'yearly', label: 'DPR / NMDPRA License', category: 6, critical: true, sector: 'oil-gas' },
  'environmental-permit': { frequency: 'yearly', label: 'Environmental Impact Assessment', category: 6, critical: true, sector: 'oil-gas' },
  'safety-cert': { frequency: 'yearly', label: 'Safety & Health Certification', category: 6, critical: false, sector: 'oil-gas' },
  'gas-installation': { frequency: 'yearly', label: 'Gas Installation Permit', category: 6, critical: false, sector: 'oil-gas' },
  'oil-prospecting': { frequency: 'yearly', label: 'Oil Prospecting License (OPL)', category: 6, critical: false, sector: 'oil-gas' },
  'gas-flaring-permit': { frequency: 'yearly', label: 'Gas Flaring Permit', category: 6, critical: false, sector: 'oil-gas' },

  // ----- Agriculture -----
  'farm-reg': { frequency: 'yearly', label: 'Farm Registration Certificate', category: 6, critical: true, sector: 'agriculture' },
  'agro-processing': { frequency: 'yearly', label: 'Agro-Processing License', category: 6, critical: true, sector: 'agriculture' },
  'pesticide-permit': { frequency: 'yearly', label: 'Pesticide / Fertilizer Permit', category: 6, critical: false, sector: 'agriculture' },
  'export-permit-agric': { frequency: 'yearly', label: 'Agricultural Export Permit', category: 6, critical: false, sector: 'agriculture' },
  'land-title': { frequency: 'one-time', label: 'Agricultural Land Title / CofO', category: 6, critical: true, sector: 'agriculture' },
  'irrigation-permit': { frequency: 'yearly', label: 'Irrigation Water Permit', category: 6, critical: false, sector: 'agriculture' },

  // ----- Real Estate -----
  'property-reg': { frequency: 'one-time', label: 'Property Registration / Deed of Title', category: 6, critical: true, sector: 'real-estate' },
  'survey-plan': { frequency: 'one-time', label: 'Survey Plan / Site Plan', category: 6, critical: true, sector: 'real-estate' },
  'estate-agent-license': { frequency: 'yearly', label: 'Estate Agent License', category: 6, critical: true, sector: 'real-estate' },
  'tenancy-agmt': { frequency: 'one-time', label: 'Standard Tenancy Agreement Template', category: 6, critical: false, sector: 'real-estate' },
  'building-plan': { frequency: 'one-time', label: 'Building Plan Approval', category: 6, critical: false, sector: 'real-estate' },

  // ----- Healthcare -----
  'medical-license': { frequency: 'yearly', label: 'Medical Practice License', category: 6, critical: true, sector: 'healthcare' },
  'hmo-reg': { frequency: 'yearly', label: 'HMO Registration Certificate', category: 6, critical: true, sector: 'healthcare' },
  'pharmacy-permit': { frequency: 'yearly', label: 'Pharmacy Registration Permit', category: 6, critical: true, sector: 'healthcare' },
  'health-facility-reg': { frequency: 'yearly', label: 'Health Facility Registration', category: 6, critical: true, sector: 'healthcare' },
  'laboratory-cert': { frequency: 'yearly', label: 'Medical Laboratory Certification', category: 6, critical: false, sector: 'healthcare' },

  // ----- Education -----
  'school-reg': { frequency: 'yearly', label: 'School Registration Certificate (MOE)', category: 6, critical: true, sector: 'education' },
  'accreditation': { frequency: 'yearly', label: 'Accreditation Certificate', category: 6, critical: true, sector: 'education' },
  'curriculum-approval': { frequency: 'yearly', label: 'Curriculum Approval Letter', category: 6, critical: false, sector: 'education' },
  'teacher-cert': { frequency: 'yearly', label: 'Teaching Certification', category: 6, critical: false, sector: 'education' },

  // ----- Technology -----
  'software-license': { frequency: 'yearly', label: 'Software Business License', category: 6, critical: true, sector: 'tech' },
  'nitda-reg': { frequency: 'yearly', label: 'NITDA Registration', category: 6, critical: true, sector: 'tech' },
  'data-protection-reg': { frequency: 'yearly', label: 'Data Protection Registration (NDPC)', category: 6, critical: true, sector: 'tech' },
  'ict-permit': { frequency: 'yearly', label: 'ICT / Telecom Permit', category: 6, critical: false, sector: 'tech' },

  // ----- Financial Services -----
  'banking-license': { frequency: 'yearly', label: 'Banking / Microfinance License', category: 6, critical: true, sector: 'financial' },
  'sec-reg': { frequency: 'yearly', label: 'SEC Registration', category: 6, critical: true, sector: 'financial' },
  'insurance-license': { frequency: 'yearly', label: 'Insurance / Broker License', category: 6, critical: true, sector: 'financial' },
  'aml-compliance': { frequency: 'yearly', label: 'AML / KYC Compliance Policy', category: 6, critical: true, sector: 'financial' },

  // ----- Construction -----
  'building-permit': { frequency: 'yearly', label: 'Building / Construction Permit', category: 6, critical: true, sector: 'construction' },
  'coren-reg': { frequency: 'yearly', label: 'COREN Registration (Engineers)', category: 6, critical: true, sector: 'construction' },
  'site-safety': { frequency: 'yearly', label: 'Site Safety Certificate', category: 6, critical: true, sector: 'construction' },
  'contractor-reg': { frequency: 'yearly', label: 'Contractor Registration Certificate', category: 6, critical: true, sector: 'construction' },
  'structural-report': { frequency: 'yearly', label: 'Structural Integrity Report', category: 6, critical: false, sector: 'construction' },

  // ----- Transport -----
  'vehicle-license': { frequency: 'yearly', label: 'Commercial Vehicle License', category: 6, critical: true, sector: 'transport' },
  'transport-permit': { frequency: 'yearly', label: 'Transportation / Logistics Permit', category: 6, critical: true, sector: 'transport' },
  'fleet-reg': { frequency: 'yearly', label: 'Fleet Registration Certificate', category: 6, critical: false, sector: 'transport' },
  'driver-cert': { frequency: 'yearly', label: 'Driver Certification / Training', category: 6, critical: false, sector: 'transport' },

  // ----- Manufacturing -----
  'factory-license': { frequency: 'yearly', label: 'Factory / Industrial License', category: 6, critical: true, sector: 'manufacturing' },
  'soncap-cert': { frequency: 'yearly', label: 'SONCAP Certification', category: 6, critical: true, sector: 'manufacturing' },
  'industrial-permit': { frequency: 'yearly', label: 'Industrial / Environmental Permit', category: 6, critical: true, sector: 'manufacturing' },
  'product-reg': { frequency: 'yearly', label: 'Product Registration (NIS / SON)', category: 6, critical: false, sector: 'manufacturing' },

  // ----- Food & Beverage -----
  'food-safety': { frequency: 'yearly', label: 'Food Safety / Hygiene Certificate', category: 6, critical: true, sector: 'food-beverage' },
  'nafdac-food': { frequency: 'yearly', label: 'NAFDAC Food Registration', category: 6, critical: true, sector: 'food-beverage' },
  'health-permit': { frequency: 'yearly', label: 'Health / Sanitation Permit', category: 6, critical: true, sector: 'food-beverage' },
  'liquor-license': { frequency: 'yearly', label: 'Liquor / Alcohol License', category: 6, critical: false, sector: 'food-beverage' },

  // ----- Trade -----
  'export-license': { frequency: 'yearly', label: 'General Export License', category: 6, critical: true, sector: 'trade' },
  'import-license': { frequency: 'yearly', label: 'General Import License', category: 6, critical: true, sector: 'trade' },
  'bill-of-lading': { frequency: 'one-time', label: 'Bill of Lading (Sample)', category: 6, critical: false, sector: 'trade' },

  // ----- Government -----
  'bpp-reg': { frequency: 'yearly', label: 'BPP Registration (Bureau of Procurement)', category: 6, critical: true, sector: 'government' },
  'experience-cert': { frequency: 'one-time', label: 'Certificate of Experience', category: 6, critical: false, sector: 'government' },

  // ----- International -----
  'duns': { frequency: 'one-time', label: 'DUNS Number', category: 6, critical: true, sector: 'international' },
  'global-tax-id': { frequency: 'one-time', label: 'Global Tax ID', category: 6, critical: true, sector: 'international' },
  'export-license-intl': { frequency: 'yearly', label: 'International Export License', category: 6, critical: false, sector: 'international' },
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Get frequency for a document
 */
export function getDocumentFrequency(docId) {
  return RECURRING_DOCUMENTS[docId]?.frequency || 'one-time'
}

/**
 * Get document category
 */
export function getDocumentCategory(docId) {
  return RECURRING_DOCUMENTS[docId]?.category || 1
}

/**
 * Check if document is critical
 */
export function isDocumentCritical(docId) {
  return RECURRING_DOCUMENTS[docId]?.critical || false
}

/**
 * Get sector for a document
 */
export function getDocumentSector(docId) {
  return RECURRING_DOCUMENTS[docId]?.sector || null
}

/**
 * Get all documents for a specific sector
 */
export function getDocumentsBySector(sectorId) {
  const docs = []
  for (const [id, config] of Object.entries(RECURRING_DOCUMENTS)) {
    if (config.sector === sectorId) {
      docs.push({ id, ...config })
    }
  }
  return docs
}

/**
 * Get all recurring documents that need attention
 */
export function getPendingRecurringDocuments(documents) {
  const now = new Date()
  const month = now.getMonth() + 1 // 1-12
  const year = now.getFullYear()
  const week = Math.ceil((now - new Date(year, 0, 1)) / (7 * 24 * 60 * 60 * 1000))
  
  const pending = []
  
  for (const doc of documents) {
    const config = RECURRING_DOCUMENTS[doc.id]
    if (!config) continue
    
    const isUploaded = doc.status === 'uploaded' || doc.status === 'verified'
    
    switch (config.frequency) {
      case 'one-time':
        if (doc.status === 'missing') {
          pending.push({
            ...doc,
            ...config,
            urgency: 'high',
            message: 'This document is required for investor readiness',
          })
        }
        break
        
      case 'yearly':
        if (!isUploaded || (config.month && month >= config.month)) {
          const monthNames = { 3: 'March', 6: 'June', 12: 'December' }
          pending.push({
            ...doc,
            ...config,
            urgency: 'medium',
            message: `Annual update required${config.month ? ` (Due: ${monthNames[config.month] || ''})` : ''}`,
          })
        }
        break
        
      case 'quarterly':
        if (!isUploaded) {
          pending.push({
            ...doc,
            ...config,
            urgency: 'medium',
            message: `Quarterly update required for Q${Math.ceil(month / 3)} ${year}`,
          })
        }
        break
        
      case 'monthly':
        if (!isUploaded) {
          pending.push({
            ...doc,
            ...config,
            urgency: 'low',
            message: `Monthly update required for ${new Date().toLocaleString('default', { month: 'long' })} ${year}`,
          })
        }
        break
        
      case 'weekly':
        if (!isUploaded) {
          pending.push({
            ...doc,
            ...config,
            urgency: 'low',
            message: `Weekly update required for week ${week}`,
          })
        }
        break
    }
  }
  
  return pending
}

/**
 * Get count of pending documents by sector
 */
export function getPendingCountBySector(documents) {
  const pending = getPendingRecurringDocuments(documents)
  const bySector = {}
  
  for (const doc of pending) {
    const sector = doc.sector || 'core'
    if (!bySector[sector]) bySector[sector] = 0
    bySector[sector]++
  }
  
  return bySector
}

/**
 * Get document status summary
 */
export function getDocumentSummary(documents) {
  const total = documents.length
  const uploaded = documents.filter(d => d.status === 'uploaded' || d.status === 'verified').length
  const missing = documents.filter(d => d.status === 'missing').length
  const criticalMissing = documents.filter(d => d.critical && d.status === 'missing').length
  
  return {
    total,
    uploaded,
    missing,
    criticalMissing,
    completionRate: total > 0 ? Math.round((uploaded / total) * 100) : 0,
    isInvestorReady: criticalMissing === 0 && uploaded >= Math.ceil(total * 0.8),
  }
}

export default {
  RECURRING_DOCUMENTS,
  getDocumentFrequency,
  getDocumentCategory,
  isDocumentCritical,
  getDocumentSector,
  getDocumentsBySector,
  getPendingRecurringDocuments,
  getPendingCountBySector,
  getDocumentSummary,
}