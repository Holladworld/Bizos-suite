import { useState, useMemo, useEffect } from 'react'
import {
  ChevronDown, CheckCircle2, AlertTriangle, Upload, FileText, X, ShieldAlert,
  Lock, Handshake, Download, Check, Clock, RefreshCw, FileEdit, Archive, XCircle,
  Building2, Wallet, Users, ShieldCheck, Scale, ArrowRight, ExternalLink, ArrowLeft,
  Globe, Search, Filter, Star, Briefcase, Languages, MessageCircle
} from 'lucide-react'
import { getLocalizedLabels } from '../lib/localization'
import AgentModal from '../components/AgentModal'
import { useToast } from '../lib/ToastContext'
import { documentsApi, agentRequestsApi, agentMarketplaceApi } from '../lib/api'
import { supabase } from '../lib/supabase'
import { calculateScore, CATEGORY_LABELS } from '../lib/governanceScore'
import { getSignedUrlByPath } from '../lib/storage'
import { getCountryDocuments, getCountryCategories, getCountryDocumentsList } from '../data/country-documents'
import { getAppMode } from '../lib/mode'
import { getPlans, getCategoryAccess } from '../data/pricing'

// ✅ Legal components
import DocumentCard from '../components/legal/DocumentCard'
import DocumentFilters from '../components/legal/DocumentFilters'
import DocumentUpload from '../components/legal/DocumentUpload'
import DocumentPreview from '../components/legal/DocumentPreview'
import { Card, Badge, Button, EmptyState, Spinner, Modal } from '../components/ui'

// Status meta for document display
const STATUS_META = {
  uploaded: { label: 'Uploaded', cls: 'border-neutral-300 text-neutral-800 bg-neutral-100', icon: Upload },
  pending: { label: 'Processing', cls: 'border-neutral-300 text-neutral-800 bg-neutral-100', icon: AlertTriangle },
  missing: { label: 'Missing', cls: 'border-black text-black bg-neutral-100', icon: AlertTriangle },
  draft: { label: 'Draft Pending Review', cls: 'border-neutral-400 text-neutral-900 bg-neutral-100', icon: FileEdit },
  awaiting: { label: 'Awaiting Verification', cls: 'border-neutral-300 text-neutral-800 bg-neutral-100', icon: Clock },
  verified: { label: 'Verified', cls: 'border-black text-white bg-black', icon: CheckCircle2 },
  rejected: { label: 'Closed - Rejected', cls: 'border-neutral-400 text-neutral-900 bg-neutral-100', icon: XCircle },
  archived: { label: 'Closed - Archived', cls: 'border-neutral-200 text-neutral-500 bg-neutral-50', icon: Archive },
}

const CATEGORY_ICONS = { Building2, Wallet, Users, ShieldCheck, Scale }

function healthColor(score) {
  const numScore = typeof score === 'number' ? score : 0
  if (numScore >= 70) return { bar: 'bg-black', text: 'text-black', label: 'Venture-Grade' }
  if (numScore >= 41) return { bar: 'bg-neutral-600', text: 'text-neutral-700', label: 'Building' }
  return { bar: 'bg-neutral-400', text: 'text-neutral-500', label: 'Early Stage' }
}

export default function LegalScreen({ 
  country = 'Nigeria', 
  companyName, 
  onAgentRequest, 
  currentPlan = 'growth', 
  onNavigateBilling, 
  companyId, 
  onNavigate 
}) {
  const [docs, setDocs] = useState([])
  const [openCats, setOpenCats] = useState({})
  const [agentTarget, setAgentTarget] = useState(null)
  const [templateModal, setTemplateModal] = useState(null)
  const [signedUrls, setSignedUrls] = useState({})
  const [previewDoc, setPreviewDoc] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [selectedCritical, setSelectedCritical] = useState(false)
  
  // ✅ Agent marketplace states
  const [showAgentMarketplace, setShowAgentMarketplace] = useState(false)
  const [availableAgents, setAvailableAgents] = useState([])
  const [loadingAgents, setLoadingAgents] = useState(false)
  const [selectedAgentForHire, setSelectedAgentForHire] = useState(null)
  
  // ✅ Country-specific document data
  const [countryDocData, setCountryDocData] = useState(null)
  const [countryCategories, setCountryCategories] = useState([])
  const [countryDocumentTemplates, setCountryDocumentTemplates] = useState([])
  
  const { toast } = useToast()
  const regulatoryItems = getLocalizedLabels(country)
  
  // Status options for filters
  const statusOptions = ['missing', 'uploaded', 'pending', 'draft', 'awaiting', 'verified', 'rejected', 'archived']

  // ============================================================
  // LOAD COUNTRY-SPECIFIC DOCUMENTS
  // ============================================================
  useEffect(() => {
    // ✅ Load country-specific document templates
    const countryData = getCountryDocuments(country)
    setCountryDocData(countryData)
    setCountryCategories(countryData?.categories || [])
    setCountryDocumentTemplates(countryData?.documents || [])
    
    // ✅ Initialize open categories based on country data
    const initialOpen = {}
    const categories = countryData?.categories || []
    categories.forEach((cat, index) => {
      // Open first 2 categories by default, or all if less than 2
      initialOpen[cat.id] = index < 2
    })
    setOpenCats(initialOpen)
    
  }, [country])

  // ============================================================
  // LOAD USER DOCUMENTS FROM DATABASE
  // ============================================================
  useEffect(() => {
    let mounted = true
    
    if (!companyId) {
      // If no companyId, use demo data
      if (countryDocumentTemplates.length > 0) {
        setDocs(countryDocumentTemplates.map((d) => ({ 
          ...d, 
          status: 'missing', 
          fileName: null,
          tier: d.category,
        })))
      }
      return
    }
    
    ;(async () => {
      try {
        const { data, error } = await documentsApi.list(companyId)
        if (!mounted) return
        
        if (!error && data && data.length > 0) {
          // Merge user documents with country templates
          const mergedDocs = countryDocumentTemplates.map((template) => {
            const userDoc = data.find(d => d.label === template.label)
            return {
              id: userDoc?.id || template.id,
              label: template.label,
              tier: template.category,
              status: userDoc?.status || 'missing',
              fileName: userDoc?.file_name || null,
              fileUrl: userDoc?.file_url || null,
              critical: template.critical || false,
              rejectReason: userDoc?.reject_reason || null,
            }
          })
          setDocs(mergedDocs)
          
          // Get signed URLs for uploaded documents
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
        } else {
          // No user documents, use templates with 'missing' status
          setDocs(countryDocumentTemplates.map((d) => ({ 
            ...d, 
            status: 'missing', 
            fileName: null,
            tier: d.category,
          })))
        }
      } catch (err) {
        console.error('Failed to fetch documents:', err)
      }
    })()
    
    return () => { mounted = false }
  }, [companyId, countryDocumentTemplates])

  // ============================================================
  // LOAD AVAILABLE AGENTS (for marketplace)
  // ============================================================
  const loadAvailableAgents = async () => {
    setLoadingAgents(true)
    const { data, error } = await agentMarketplaceApi.getAvailableAgents(country)
    if (!error && data) {
      setAvailableAgents(data)
    }
    setLoadingAgents(false)
  }

  // ============================================================
  // HANDLE AGENT SELECTION
  // ============================================================
  const handleHireAgent = async (agent, doc) => {
    if (!doc) {
      toast('Please select a document to assign to the agent.', 'error')
      return
    }
    
    // Create agent request
    const { data, error } = await agentRequestsApi.create({
      company_id: companyId,
      document_name: doc.label,
      status: 'Open',
    })
    
    if (error) {
      toast('Failed to create agent request: ' + error, 'error')
      return
    }
    
    // Assign agent to the request
    const { error: assignError } = await agentMarketplaceApi.assignAgentToProject(
      data.id, 
      agent.id
    )
    
    if (assignError) {
      toast('Failed to assign agent: ' + assignError, 'error')
      return
    }
    
    toast(`Agent ${agent.name} assigned to ${doc.label}!`, 'success')
    setShowAgentMarketplace(false)
    setSelectedAgentForHire(null)
  }

  // ============================================================
  // GET ACCESSIBLE CATEGORIES BASED ON PLAN
  // ============================================================
  const accessibleCats = useMemo(() => {
    const mode = getAppMode(country)
    const planId = currentPlan || 'seed'
    return getCategoryAccess(planId, country)
  }, [currentPlan, country])

  // ============================================================
  // TOGGLE CATEGORY
  // ============================================================
  const toggleCat = (id) => setOpenCats((p) => ({ ...p, [id]: !p[id] }))

  // ============================================================
  // DOCUMENT ACTIONS
  // ============================================================
  const handleUpload = async (docId) => {
    try {
      const doc = docs.find(d => d.id === docId || d.id === `template-${docId}`)
      if (!doc) return
      
      setDocs((prev) => prev.map((d) => 
        (d.id === docId || d.id === `template-${docId}`) 
          ? { ...d, status: 'uploaded', fileName: `${d.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf` } 
          : d
      ))
      
      if (companyId) {
        await documentsApi.updateStatus(docId, 'uploaded', { 
          file_name: `${doc.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf` 
        })
      }
      toast(`Document uploaded: ${doc.label}`, 'success')
    } catch (err) {
      console.error('Upload error:', err)
      toast('Failed to upload document', 'error')
    }
  }

  const handleApproveDraft = async (docId) => {
    try {
      setDocs((prev) => prev.map((d) => 
        d.id === docId ? { ...d, status: 'awaiting' } : d
      ))
      if (companyId) await documentsApi.updateStatus(docId, 'awaiting')
      toast('Draft approved and pushed to vault for platform verification.', 'success')
    } catch (err) {
      console.error('Approve draft error:', err)
      toast('Failed to approve draft', 'error')
    }
  }

  const handleReupload = async (docId) => {
    try {
      setDocs((prev) => prev.map((d) => 
        d.id === docId ? { ...d, status: 'pending', rejectReason: null } : d
      ))
      if (companyId) await documentsApi.updateStatus(docId, 'pending', { reject_reason: null })
      toast('Document re-uploaded for review.', 'info')
    } catch (err) {
      console.error('Reupload error:', err)
      toast('Failed to re-upload document', 'error')
    }
  }

  const handleRemove = (docId) => {
    setDocs((prev) => prev.map((d) => 
      d.id === docId ? { ...d, status: 'missing', fileName: null } : d
    ))
  }

  // ============================================================
  // AGENT REQUEST
  // ============================================================
  const handleAgentRequest = async (payload) => {
    try {
      onAgentRequest?.(payload)
      if (companyId) {
        const { data: { user } } = await supabase.auth.getUser()
        await agentRequestsApi.create({ 
          company_id: companyId, 
          document_name: payload.docName, 
          status: 'Open' 
        })
        
        const { data: admins } = await supabase
          .from('profiles')
          .select('id, email')
          .eq('role', 'admin')
        if (admins && admins.length > 0) {
          await Promise.all(
            admins.map(async (admin) => {
              await supabase.rpc('create_notification_with_email', {
                p_user_id: admin.id,
                p_type: 'agent_request',
                p_title: `New agent request: ${payload.docName}`,
                p_message: payload.message || `Agent inquiry for ${payload.docName} from ${payload.email || 'a founder'}`,
                p_data: { company_id: companyId, document_name: payload.docName, founder_email: payload.email },
              })
              if (admin.email) {
                try {
                  await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification-email`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      to: admin.email,
                      type: 'agent_request',
                      title: `New agent request: ${payload.docName}`,
                      message: payload.message || `Agent inquiry for ${payload.docName} from ${payload.email || 'a founder'}`,
                    }),
                  })
                } catch { /* best-effort */ }
              }
            })
          )
        }
      }
      toast(`Agent request submitted for: ${payload.docName}`, 'success')
    } catch (err) {
      console.error('Agent request error:', err)
      toast('Failed to submit agent request', 'error')
    }
  }

  // ============================================================
  // FILTER DOCUMENTS
  // ============================================================
  const filterDocs = (docsToFilter) => {
    return docsToFilter.filter(doc => {
      // Search filter
      if (searchQuery && !doc.label.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false
      }
      // Category filter
      if (selectedCategory && doc.tier !== parseInt(selectedCategory)) {
        return false
      }
      // Status filter
      if (selectedStatus && doc.status !== selectedStatus) {
        return false
      }
      // Critical filter
      if (selectedCritical && !doc.critical) {
        return false
      }
      return true
    })
  }

  // ============================================================
  // CALCULATE HEALTH SCORE
  // ============================================================
  const { healthScore, categoryBreakdown } = useMemo(() => {
    try {
      if (!docs || docs.length === 0) {
        return {
          healthScore: 0,
          categoryBreakdown: countryCategories.map((c) => ({
            key: c.id,
            label: c.name || 'Unknown',
            value: 0,
          })),
        }
      }
      
      const result = calculateScore(docs.map((d) => ({ category: d.tier, status: d.status })))
      
      let score = 0
      if (typeof result === 'number') {
        score = result
      } else if (result && typeof result === 'object') {
        score = result.overall || result.score || 0
      } else {
        score = 0
      }
      
      const breakdown = countryCategories.map((cat) => {
        const catDocs = docs.filter((d) => d.tier === cat.id)
        const good = catDocs.filter((d) => ['uploaded', 'awaiting', 'verified'].includes(d.status)).length
        const pct = catDocs.length > 0 ? Math.round((good / catDocs.length) * 100) : 0
        return { key: cat.id, label: cat.name, value: pct }
      })
      
      return { healthScore: Number(score), categoryBreakdown: breakdown }
    } catch (err) {
      console.error('Error calculating health score:', err)
      return {
        healthScore: 0,
        categoryBreakdown: countryCategories.map((c) => ({
          key: c.id,
          label: c.name || 'Unknown',
          value: 0,
        })),
      }
    }
  }, [docs, countryCategories])

  const hc = healthColor(healthScore)

  const ipMissing = docs?.find((d) => d.id === 'ip-assign')?.status === 'missing'
  const founderMissing = docs?.find((d) => d.id === 'founder-agmt')?.status === 'missing'
  const showCritical = ipMissing || founderMissing
  const missingCount = docs?.filter((d) => d.status === 'missing').length || 0

  if (!countryCategories || countryCategories.length === 0) {
    return <div className="p-8 text-black">Loading document categories for {country}...</div>
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-8 sm:space-y-10 animate-fade-in bg-white text-black">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-black">Legal & Compliance</h1>
            <p className="text-sm text-neutral-600 mt-1">
              Functional governance architecture · {countryDocData?.name || country} 
              <span className="ml-2 text-xs text-neutral-400">
                ({countryDocData?.totalDocuments || 0} documents)
              </span>
            </p>
          </div>
          <Badge variant="primary" size="lg">
            <Globe size={14} className="mr-1" /> {country}
          </Badge>
        </div>
      </div>

      {/* Document Filters */}
      <DocumentFilters
        categories={countryCategories}
        statuses={statusOptions}
        searchQuery={searchQuery}
        selectedCategory={selectedCategory}
        selectedStatus={selectedStatus}
        selectedCritical={selectedCritical}
        onSearchChange={setSearchQuery}
        onFilterChange={({ category, status, critical }) => {
          setSelectedCategory(category || '')
          setSelectedStatus(status || '')
          setSelectedCritical(critical || false)
        }}
      />

      {/* Governance Health Score */}
      <section className="border border-black p-6 bg-white">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-black">Governance Health Score</h3>
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold font-mono ${hc.text}`}>{typeof healthScore === 'number' ? healthScore : 0}%</span>
            <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border border-black text-black uppercase tracking-wider`}>
              {hc.label}
            </span>
          </div>
        </div>
        <div className="w-full h-2 bg-neutral-100 mb-5 border border-neutral-200">
          <div className={`h-full transition-all duration-500 ${hc.bar}`} style={{ width: `${typeof healthScore === 'number' ? healthScore : 0}%` }} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {categoryBreakdown.map((c) => {
            const cc = healthColor(c.value)
            return (
              <div key={c.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-neutral-600">{c.label}</span>
                  <span className={`text-xs font-mono font-semibold ${cc.text}`}>{c.value}%</span>
                </div>
                <div className="w-full h-1.5 bg-neutral-100 border border-neutral-200">
                  <div className={`h-full ${cc.bar}`} style={{ width: `${c.value}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Regulatory Identifiers */}
      <section>
        <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-500 mb-4">
          Regulatory Identifiers ({country})
        </h2>
        <div className="border border-black divide-y divide-neutral-200 bg-white">
          {regulatoryItems && regulatoryItems.map((item) => (
            <div key={item.id} className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {item.status === 'ok' ? (
                  <CheckCircle2 size={16} className="text-black" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-black bg-neutral-100 shrink-0" />
                )}
                <span className="text-sm text-black font-medium">{item.label}</span>
              </div>
              <span className={`font-mono text-xs font-semibold ${item.status === 'ok' ? 'text-black' : 'text-neutral-500'}`}>
                {item.value || (item.status === 'ok' ? 'Verified' : 'Unverified')}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Critical Risk Alert */}
      {showCritical && (
        <div className="border border-black bg-neutral-100 px-6 py-4 flex items-start gap-3">
          <ShieldAlert size={20} className="text-black mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-bold text-black uppercase tracking-wide">
              Critical Risk Notice: Unassigned Intellectual Property
            </p>
            <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
              Upload an IP Assignment Agreement to resolve this. Missing founder or IP assignment documents
              create direct ownership risk during investor due diligence.
            </p>
          </div>
        </div>
      )}

      {missingCount > 0 && (
        <div className="border border-black bg-white px-5 py-3 flex items-center gap-2">
          <AlertTriangle size={15} className="text-black shrink-0" />
          <p className="text-xs font-medium text-black">
            Missing documents may block investor due diligence. {missingCount} document(s) require attention.
          </p>
        </div>
      )}

      {/* Functional Categories */}
      {countryCategories.map((cat) => {
        const catDocs = docs?.filter((d) => d.tier === cat.id) || []
        const filteredDocs = filterDocs(catDocs)
        const isOpen = openCats[cat.id] || false
        const isLocked = !accessibleCats.includes(cat.id)
        const CatIcon = CATEGORY_ICONS[cat.icon] || FileText
        
        return (
          <section key={cat.id}>
            <button
              onClick={() => toggleCat(cat.id)}
              className="w-full flex items-center justify-between pb-3 border-b border-black text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 border border-black bg-neutral-100 flex items-center justify-center">
                  <CatIcon size={15} className="text-black" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-black flex items-center gap-2 uppercase tracking-wide">
                    {cat.name}
                    {isLocked && <Lock size={12} className="text-neutral-500" />}
                  </h2>
                  <p className="text-xs text-neutral-500 font-mono mt-0.5">
                    {filteredDocs.length} of {catDocs.length} documents
                  </p>
                </div>
              </div>
              <ChevronDown size={18} className={`text-black transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
              <div className="relative mt-5 animate-fade-in">
                {isLocked ? (
                  <div className="flex items-center justify-center bg-white/80 backdrop-blur-xs p-12 border border-black">
                    <div className="bg-white border-2 border-black px-6 py-5 max-w-md text-center shadow-lg">
                      <Lock size={20} className="text-black mx-auto mb-3" />
                      <p className="text-sm font-bold text-black uppercase tracking-wide">Governance Upgrade Required</p>
                      <p className="text-xs text-neutral-600 mt-1.5 mb-4 leading-relaxed">
                        Upgrade to the Growth or Enterprise Plan to unlock this category.
                      </p>
                      <button
                        onClick={() => onNavigateBilling?.()}
                        className="btn-primary text-xs flex items-center gap-1.5 mx-auto"
                      >
                        Upgrade Workspace Plan <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                ) : filteredDocs.length === 0 ? (
                  <div className="text-center py-12 text-neutral-500 border border-black bg-white">
                    <FileText size={32} className="mx-auto mb-3 text-neutral-300" />
                    <p className="text-sm font-medium">No documents in this category</p>
                    <p className="text-xs text-muted mt-1">Upload a document to get started</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredDocs.map((doc) => (
                      <DocumentCard
                        key={doc.id}
                        document={{
                          ...doc,
                          label: doc.label,
                          status: doc.status,
                          fileName: doc.fileName,
                          critical: doc.critical,
                          rejectReason: doc.rejectReason,
                        }}
                        onUpload={() => handleUpload(doc.id)}
                        onView={() => setPreviewDoc(doc)}
                        onRequestAgent={() => {
                          // Open agent marketplace for this document
                          setSelectedAgentForHire(doc)
                          loadAvailableAgents()
                          setShowAgentMarketplace(true)
                        }}
                        signedUrl={signedUrls[doc.id]}
                        onApprove={() => handleApproveDraft(doc.id)}
                        onReupload={() => handleReupload(doc.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )
      })}

      {/* ============================================================
          AGENT MARKETPLACE MODAL
          ============================================================ */}
      <Modal
        open={showAgentMarketplace}
        onClose={() => setShowAgentMarketplace(false)}
        title="Hire a Compliance Agent"
        description={`Find and hire a verified agent for "${selectedAgentForHire?.label || 'your document'}"`}
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setShowAgentMarketplace(false)}>
            Close
          </Button>
        }
      >
        <div className="space-y-4">
          {loadingAgents ? (
            <div className="flex justify-center py-8">
              <Spinner size="lg" />
            </div>
          ) : availableAgents.length === 0 ? (
            <div className="text-center py-8">
              <Globe size={32} className="text-neutral-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-ink">No agents available</p>
              <p className="text-xs text-muted mt-1">Check back later or request a specific agent</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {availableAgents.map((agent) => (
                <div key={agent.id} className="border border-neutral-200 rounded-lg p-4 hover:border-brand transition-colors">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-brand-soft rounded-full flex items-center justify-center shrink-0">
                      <span className="text-lg font-bold text-brand">{agent.name?.charAt(0) || 'A'}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-ink">{agent.name}</h4>
                          <p className="text-xs text-muted">{agent.country}</p>
                        </div>
                        <Badge variant="success" size="sm">Available</Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted">
                        <span className="flex items-center gap-1">
                          <Briefcase size={12} /> {agent.experience_years || 0} years
                        </span>
                        <span className="flex items-center gap-1">
                          <Star size={12} className="text-amber-500" /> {agent.rating?.toFixed(1) || 'New'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Languages size={12} /> {agent.languages?.slice(0, 2).join(', ')}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {agent.specialties?.slice(0, 3).map((s) => (
                          <Badge key={s} variant="default" size="sm">{s}</Badge>
                        ))}
                      </div>
                      <div className="mt-2 text-xs text-muted">
                        Rate: <span className="font-semibold text-ink">
                          {agent.currency === 'NGN' ? '₦' : '$'}{agent.hourly_rate || '50'}/hr
                        </span>
                      </div>
                    </div>
                    <Button 
                      variant="primary" 
                      size="sm"
                      onClick={() => handleHireAgent(agent, selectedAgentForHire)}
                    >
                      Hire Agent
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <div className="text-center text-xs text-muted pt-2">
            <button 
              onClick={() => {
                setShowAgentMarketplace(false)
                // Open the regular agent request modal
                setAgentTarget({ 
                  docName: selectedAgentForHire?.label || 'Document', 
                  companyName: companyName || 'Your Company' 
                })
              }}
              className="text-brand hover:text-brand-dark underline"
            >
              Or request a specific agent →
            </button>
          </div>
        </div>
      </Modal>

      {/* Template Lock Modal */}
      {templateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setTemplateModal(null)} aria-hidden />
          <div className="relative bg-surface border border-neutral-200 w-full max-w-sm animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <h2 className="text-sm font-semibold text-ink">Bizos Template Library</h2>
              <button onClick={() => setTemplateModal(null)} className="text-neutral-400 hover:text-ink"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="w-10 h-10 bg-brand-soft flex items-center justify-center">
                <FileText size={18} className="text-brand" />
              </div>
              <p className="text-sm font-semibold text-ink">Unlock Institutional Blueprints</p>
              <p className="text-xs text-muted leading-relaxed">
                Upgrade your workspace plan to access our verified library of premium enterprise templates, legal frameworks, and compliance matrices.
              </p>
              <button
                onClick={() => { setTemplateModal(null); onNavigateBilling?.() }}
                className="btn-primary text-xs w-full justify-center flex items-center gap-1.5"
              >
                Go to Billing <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Agent Modal (for specific agent request) */}
      <AgentModal
        open={!!agentTarget}
        onClose={() => setAgentTarget(null)}
        docName={agentTarget?.docName}
        companyName={agentTarget?.companyName}
        onSubmit={handleAgentRequest}
      />

      {/* Document Preview Modal */}
      <DocumentPreview
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
        signedUrl={previewDoc ? signedUrls[previewDoc.id] : null}
      />
    </div>
  )
}