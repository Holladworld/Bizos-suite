// src/data/sector-documents.js
// Complete sector definitions with tags

export const SECTORS = [
  { id: 'oil-gas', label: 'Oil & Gas / Energy', icon: 'Fuel', emoji: '🛢️', category: 'Industry' },
  { id: 'agriculture', label: 'Agriculture / Farming', icon: 'Sprout', emoji: '🌾', category: 'Industry' },
  { id: 'real-estate', label: 'Real Estate / Property', icon: 'Home', emoji: '🏠', category: 'Industry' },
  { id: 'healthcare', label: 'Healthcare / Medical', icon: 'Heart', emoji: '🏥', category: 'Service' },
  { id: 'education', label: 'Education / Training', icon: 'GraduationCap', emoji: '📚', category: 'Service' },
  { id: 'tech', label: 'Technology / ICT', icon: 'Laptop', emoji: '💻', category: 'Service' },
  { id: 'financial', label: 'Financial Services', icon: 'Bank', emoji: '🏦', category: 'Service' },
  { id: 'construction', label: 'Construction', icon: 'HardHat', emoji: '🏗️', category: 'Industry' },
  { id: 'transport', label: 'Transport / Logistics', icon: 'Truck', emoji: '🚚', category: 'Industry' },
  { id: 'manufacturing', label: 'Manufacturing', icon: 'Factory', emoji: '🏭', category: 'Industry' },
  { id: 'food-beverage', label: 'Food & Beverage', icon: 'Utensils', emoji: '🍽️', category: 'Industry' },
  { id: 'trade', label: 'Import / Export', icon: 'Globe', emoji: '🌍', category: 'Trade' },
  { id: 'government', label: 'Government Contracting', icon: 'Building', emoji: '🏛️', category: 'Trade' },
  { id: 'international', label: 'International Business', icon: 'Earth', emoji: '🌐', category: 'Trade' },
]

export const SECTOR_DOCUMENTS = {
  // ----- Oil & Gas -----
  'oil-gas': [
    { id: 'dpr-license', label: 'DPR / NMDPRA License', recurring: 'yearly', critical: true },
    { id: 'environmental-permit', label: 'Environmental Impact Assessment', recurring: 'yearly', critical: true },
    { id: 'safety-cert', label: 'Safety & Health Certification', recurring: 'yearly', critical: false },
    { id: 'gas-installation', label: 'Gas Installation Permit', recurring: 'yearly', critical: false },
    { id: 'oil-prospecting', label: 'Oil Prospecting License (OPL)', recurring: 'yearly', critical: false },
    { id: 'gas-flaring-permit', label: 'Gas Flaring Permit', recurring: 'yearly', critical: false },
  ],

  // ----- Agriculture -----
  agriculture: [
    { id: 'farm-reg', label: 'Farm Registration Certificate', recurring: 'yearly', critical: true },
    { id: 'agro-processing', label: 'Agro-Processing License', recurring: 'yearly', critical: true },
    { id: 'pesticide-permit', label: 'Pesticide / Fertilizer Permit', recurring: 'yearly', critical: false },
    { id: 'export-permit-agric', label: 'Agricultural Export Permit', recurring: 'yearly', critical: false },
    { id: 'land-title', label: 'Agricultural Land Title / CofO', recurring: 'one-time', critical: true },
    { id: 'irrigation-permit', label: 'Irrigation Water Permit', recurring: 'yearly', critical: false },
  ],

  // ----- Real Estate -----
  'real-estate': [
    { id: 'property-reg', label: 'Property Registration / Deed of Title', recurring: 'one-time', critical: true },
    { id: 'survey-plan', label: 'Survey Plan / Site Plan', recurring: 'one-time', critical: true },
    { id: 'estate-agent-license', label: 'Estate Agent License', recurring: 'yearly', critical: true },
    { id: 'tenancy-agmt', label: 'Standard Tenancy Agreement Template', recurring: 'one-time', critical: false },
    { id: 'building-plan', label: 'Building Plan Approval', recurring: 'one-time', critical: false },
  ],

  // ----- Healthcare -----
  healthcare: [
    { id: 'medical-license', label: 'Medical Practice License', recurring: 'yearly', critical: true },
    { id: 'hmo-reg', label: 'HMO Registration Certificate', recurring: 'yearly', critical: true },
    { id: 'pharmacy-permit', label: 'Pharmacy Registration Permit', recurring: 'yearly', critical: true },
    { id: 'health-facility-reg', label: 'Health Facility Registration', recurring: 'yearly', critical: true },
    { id: 'laboratory-cert', label: 'Medical Laboratory Certification', recurring: 'yearly', critical: false },
  ],

  // ----- Education -----
  education: [
    { id: 'school-reg', label: 'School Registration Certificate (MOE)', recurring: 'yearly', critical: true },
    { id: 'accreditation', label: 'Accreditation Certificate', recurring: 'yearly', critical: true },
    { id: 'curriculum-approval', label: 'Curriculum Approval Letter', recurring: 'yearly', critical: false },
    { id: 'teacher-cert', label: 'Teaching Certification', recurring: 'yearly', critical: false },
  ],

  // ----- Tech -----
  tech: [
    { id: 'software-license', label: 'Software Business License', recurring: 'yearly', critical: true },
    { id: 'nitda-reg', label: 'NITDA Registration', recurring: 'yearly', critical: true },
    { id: 'data-protection-reg', label: 'Data Protection Registration (NDPC)', recurring: 'yearly', critical: true },
    { id: 'ict-permit', label: 'ICT / Telecom Permit', recurring: 'yearly', critical: false },
  ],

  // ----- Financial -----
  financial: [
    { id: 'banking-license', label: 'Banking / Microfinance License', recurring: 'yearly', critical: true },
    { id: 'sec-reg', label: 'SEC Registration', recurring: 'yearly', critical: true },
    { id: 'insurance-license', label: 'Insurance / Broker License', recurring: 'yearly', critical: true },
    { id: 'aml-compliance', label: 'AML / KYC Compliance Policy', recurring: 'yearly', critical: true },
  ],

  // ----- Construction -----
  construction: [
    { id: 'building-permit', label: 'Building / Construction Permit', recurring: 'yearly', critical: true },
    { id: 'coren-reg', label: 'COREN Registration (Engineers)', recurring: 'yearly', critical: true },
    { id: 'site-safety', label: 'Site Safety Certificate', recurring: 'yearly', critical: true },
    { id: 'contractor-reg', label: 'Contractor Registration Certificate', recurring: 'yearly', critical: true },
    { id: 'structural-report', label: 'Structural Integrity Report', recurring: 'yearly', critical: false },
  ],

  // ----- Transport -----
  transport: [
    { id: 'vehicle-license', label: 'Commercial Vehicle License', recurring: 'yearly', critical: true },
    { id: 'transport-permit', label: 'Transportation / Logistics Permit', recurring: 'yearly', critical: true },
    { id: 'fleet-reg', label: 'Fleet Registration Certificate', recurring: 'yearly', critical: false },
    { id: 'driver-cert', label: 'Driver Certification / Training', recurring: 'yearly', critical: false },
  ],

  // ----- Manufacturing -----
  manufacturing: [
    { id: 'factory-license', label: 'Factory / Industrial License', recurring: 'yearly', critical: true },
    { id: 'soncap-cert', label: 'SONCAP Certification', recurring: 'yearly', critical: true },
    { id: 'industrial-permit', label: 'Industrial / Environmental Permit', recurring: 'yearly', critical: true },
    { id: 'product-reg', label: 'Product Registration (NIS / SON)', recurring: 'yearly', critical: false },
  ],

  // ----- Food & Beverage -----
  'food-beverage': [
    { id: 'food-safety', label: 'Food Safety / Hygiene Certificate', recurring: 'yearly', critical: true },
    { id: 'nafdac-food', label: 'NAFDAC Food Registration', recurring: 'yearly', critical: true },
    { id: 'health-permit', label: 'Health / Sanitation Permit', recurring: 'yearly', critical: true },
    { id: 'liquor-license', label: 'Liquor / Alcohol License', recurring: 'yearly', critical: false },
  ],

  // ----- Trade -----
  trade: [
    { id: 'export-license', label: 'General Export License', recurring: 'yearly', critical: true },
    { id: 'import-license', label: 'General Import License', recurring: 'yearly', critical: true },
    { id: 'bill-of-lading', label: 'Bill of Lading (Sample)', recurring: 'one-time', critical: false },
  ],

  // ----- Government -----
  government: [
    { id: 'bpp-reg', label: 'BPP Registration (Bureau of Procurement)', recurring: 'yearly', critical: true },
    { id: 'tax-clearance-current', label: 'Tax Clearance (Current Year)', recurring: 'yearly', critical: true },
    { id: 'experience-cert', label: 'Certificate of Experience', recurring: 'one-time', critical: false },
  ],

  // ----- International -----
  international: [
    { id: 'duns', label: 'DUNS Number', recurring: 'one-time', critical: true },
    { id: 'global-tax-id', label: 'Global Tax ID', recurring: 'one-time', critical: true },
    { id: 'export-license-intl', label: 'International Export License', recurring: 'yearly', critical: false },
  ],
}

// ✅ Helper: Get ALL sector documents for a user
export function getUserSectorDocuments(selectedSectors) {
  if (!selectedSectors || selectedSectors.length === 0) return []
  
  const allDocs = []
  const seen = new Set()
  
  for (const sector of selectedSectors) {
    const docs = SECTOR_DOCUMENTS[sector] || []
    for (const doc of docs) {
      if (!seen.has(doc.id)) {
        seen.add(doc.id)
        allDocs.push({ ...doc, sector })
      }
    }
  }
  
  return allDocs
}

// ✅ Helper: Get sector completion status
export function getSectorCompletionStatus(docs, sectorId) {
  const sectorDocs = SECTOR_DOCUMENTS[sectorId] || []
  const uploaded = sectorDocs.filter(d => {
    const userDoc = docs.find(doc => doc.id === d.id)
    return userDoc && ['uploaded', 'awaiting', 'verified'].includes(userDoc.status)
  })
  
  return {
    total: sectorDocs.length,
    uploaded: uploaded.length,
    isComplete: uploaded.length === sectorDocs.length,
    percentComplete: sectorDocs.length > 0 ? Math.round((uploaded.length / sectorDocs.length) * 100) : 0,
  }
}