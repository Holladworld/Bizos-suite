import { supabase } from './supabase'
import { uploadFile, STORAGE_LIMITS } from './storage'

function fail(message) {
  return { data: null, error: { message } }
}

export const agentDraftsApi = {
  async upload(requestId, companyId, file) {
    if (!requestId || !companyId) return fail('This request is missing its company or request information.')
    if (!file) return fail('Choose a draft file before submitting it.')
    if (!file.size) return fail('The selected draft is empty.')
    if (file.size > STORAGE_LIMITS.MAX_FILE_SIZE) return fail(`The draft is too large. Maximum size is ${STORAGE_LIMITS.MAX_FILE_SIZE_MB}MB.`)
    const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`
    if (!STORAGE_LIMITS.ALLOWED_EXTENSIONS.includes(ext) || !STORAGE_LIMITS.ALLOWED_TYPES.includes(file.type)) {
      return fail(`This file type is not supported. Allowed types: ${STORAGE_LIMITS.ALLOWED_EXTENSIONS.join(', ')}.`)
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return fail('Please sign in again before uploading the draft.')

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 180)
    const pathName = `${Date.now()}-${safeName}`
    const path = `agent-drafts/${companyId}/${requestId}/${pathName}`

    try {
      const { path: storedPath } = await uploadFile(file, companyId, 'agent-drafts', pathName)
      const { data: latest } = await supabase
        .from('agent_request_files')
        .select('version')
        .eq('request_id', requestId)
        .order('version', { ascending: false })
        .limit(1)
        .maybeSingle()
      const version = (latest?.version || 0) + 1

      const { data: fileRecord, error: fileError } = await supabase
        .from('agent_request_files')
        .insert({
          request_id: requestId,
          company_id: companyId,
          uploaded_by: user.id,
          storage_path: storedPath || path,
          file_name: file.name,
          mime_type: file.type,
          file_size: file.size,
          version,
        })
        .select()
        .single()

      if (fileError) return fail(fileError.message || 'The draft was uploaded but could not be recorded. Please try again.')

      const { data: request, error: requestError } = await supabase
        .from('agent_requests')
        .update({ status: 'Client Review', draft_uploaded_date: new Date().toISOString() })
        .eq('id', requestId)
        .eq('company_id', companyId)
        .select()
        .single()

      if (requestError) return fail(requestError.message || 'The draft was saved but the request could not be moved to Client Review.')
      return { data: { file: fileRecord, request }, error: null }
    } catch (error) {
      return fail(error?.message || 'Draft upload failed. The request status was not changed.')
    }
  },

  async list(requestId) {
    const { data, error } = await supabase
      .from('agent_request_files')
      .select('*')
      .eq('request_id', requestId)
      .order('version', { ascending: false })
    return error ? fail(error.message) : { data: data || [], error: null }
  },
}
