import React, { useState, useEffect } from 'react'
import { Eye, ExternalLink, Upload, FileText } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { documentsApi, documentPermissionsApi } from '../lib/api'
import { getSignedUrlByPath } from '../lib/storage'
import { Spinner } from '../components/ui/Spinner'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import DocumentUpload from '../components/legal/DocumentUpload'

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : '—'
}

function DocStatusBadge({ status }) {
  const statusMap = {
    missing: { label: 'Missing', variant: 'default' },
    uploaded: { label: 'Uploaded', variant: 'primary' },
    pending_founder_review: { label: 'Pending Founder Review', variant: 'warning' },
    pending_platform_verification: { label: 'Awaiting Platform Verification', variant: 'warning' },
    verified: { label: 'Verified', variant: 'success' },
    rejected: { label: 'Rejected', variant: 'error' },
    archived: { label: 'Archived', variant: 'default' },
  }
  const meta = statusMap[status] || { label: status || 'Unknown', variant: 'default' }
  return <Badge variant={meta.variant} size="sm">{meta.label}</Badge>
}

function DocumentList({ documents, emptyMessage, signedUrls, userId }) {
  if (documents.length === 0) {
    return <div className="px-6 py-8 text-center text-sm text-muted">{emptyMessage}</div>
  }

  return documents.map((doc) => (
    <div key={doc.id} className="px-6 py-4 flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <FileText size={15} className="text-muted" />
          <p className="text-sm font-medium text-ink truncate">{doc.label || doc.file_name || 'Untitled document'}</p>
          {doc.uploaded_by_id === userId && <Badge variant="primary" size="sm">My upload</Badge>}
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-muted flex-wrap">
          <span>{doc.uploaded_by_id === userId ? 'Uploaded' : `Shared by ${doc.uploaded_by || 'your company'}`}</span>
          <span>•</span>
          <span>{formatDate(doc.created_at)}</span>
          {doc.status && <><span>•</span><DocStatusBadge status={doc.status} /></>}
        </div>
      </div>
      {signedUrls[doc.id] && (
        <a href={signedUrls[doc.id]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-brand hover:text-brand-dark" title="View document">
          <Eye size={15} /> View
        </a>
      )}
    </div>
  ))
}

export function DocsView({ companyId, userId }) {
  const [myDocs, setMyDocs] = useState([])
  const [sharedDocs, setSharedDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [signedUrls, setSignedUrls] = useState({})
  const { user } = useAuth()
  const { toast } = useToast()

  useEffect(() => {
    if (!companyId || !userId) {
      setMyDocs([])
      setSharedDocs([])
      setSignedUrls({})
      setError('Your company workspace is not ready yet. Please wait a moment or refresh the page.')
      setLoading(false)
      return
    }
    loadDocs()
  }, [companyId, userId])

  const loadDocs = async () => {
    if (!companyId || !userId) return
    setLoading(true)
    setError('')
    try {
      const [myResult, permissionsResult] = await Promise.all([
        documentsApi.listForStaff(companyId, userId),
        documentPermissionsApi.getStaffAccessibleDocuments(userId),
      ])

      if (myResult?.error) throw new Error(myResult.error.message || myResult.error)
      if (permissionsResult?.error) throw new Error(permissionsResult.error.message || permissionsResult.error)

      const mine = myResult?.data || []
      const shared = (permissionsResult?.data || [])
        .map((permission) => permission.governance_documents)
        .filter((doc) => doc && doc.uploaded_by_id !== userId)

      setMyDocs(mine)
      setSharedDocs(shared)

      const urls = {}
      for (const doc of [...mine, ...shared]) {
        if (!doc?.file_url || urls[doc.id]) continue
        try {
          const url = await getSignedUrlByPath(doc.file_url, 60)
          if (url) urls[doc.id] = url
        } catch {
          // A missing signed URL should not prevent the rest of the document list from loading.
        }
      }
      setSignedUrls(urls)
    } catch (err) {
      console.error('Failed to load staff documents:', err)
      setMyDocs([])
      setSharedDocs([])
      setError(err?.message || 'We could not load your documents. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (files) => {
    if (!companyId) {
      toast('Set up or join a company before uploading documents. Documents are stored securely under a company.', 'error')
      return
    }

    setUploading(true)
    let successCount = 0
    try {
      for (const file of files) {
        const result = await documentsApi.upload(file, {
          company_id: companyId,
          label: file.name,
          category: 1,
          uploaded_by: user?.full_name || 'Staff',
        })
        if (!result?.error) {
          successCount++
        } else {
          const message = result.error?.message || result.error || 'Upload failed. Please try again.'
          toast(`Could not upload ${file.name}: ${message}`, 'error')
        }
      }

      if (successCount > 0) {
        toast(`${successCount} document${successCount > 1 ? 's were' : ' was'} uploaded successfully. Your founder may need to review it.`, 'success')
        await loadDocs()
      }
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Spinner size="lg" /></div>
  }

  return (
    <div className="p-4 sm:p-8 lg:p-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Documents</h1>
        <p className="text-sm text-muted mt-1">Your uploads and documents individually shared with you.</p>
      </div>

      {error && (
        <Card className="p-6 border border-amber-200 bg-amber-50">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-ink">Documents are unavailable right now</h3>
              <p className="text-sm text-muted mt-1">{error}</p>
            </div>
            <button onClick={loadDocs} className="btn-secondary text-xs">Try again</button>
          </div>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">My uploads</h3>
            <p className="text-xs text-muted mt-0.5">Documents you uploaded yourself.</p>
          </div>
          <Badge variant="primary">{myDocs.length}</Badge>
        </div>
        <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-lg">
          <DocumentList documents={myDocs} emptyMessage="You have not uploaded any documents yet." signedUrls={signedUrls} userId={userId} />
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Shared with me</h3>
            <p className="text-xs text-muted mt-0.5">Documents your founder or administrator has explicitly shared with you.</p>
          </div>
          <Badge variant="success">{sharedDocs.length}</Badge>
        </div>
        <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-lg">
          <DocumentList documents={sharedDocs} emptyMessage="No documents have been shared with you yet." signedUrls={signedUrls} userId={userId} />
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-sm font-semibold text-ink mb-2">Upload a document</h3>
        <p className="text-xs text-muted mb-4">Your upload is linked to your company and may require founder review.</p>
        <DocumentUpload onUpload={handleUpload} multiple={false} label="Upload document" description="Drop your document here or click to browse" />
        {uploading && <div className="mt-3 flex items-center gap-2 text-sm text-muted"><Spinner size="sm" /> Uploading document...</div>}
      </Card>
    </div>
  )
}

export default DocsView
