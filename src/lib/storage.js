import { supabase } from './supabase'

const BUCKET = 'company_documents'

export async function uploadFile(file, companyId, category, fileName) {
  const path = `${companyId}/${category}/${fileName || file.name}`
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true })
  if (error) throw error
  return { path: data.path, fullPath: `${path}` }
}

export async function getSignedUrl(companyId, category, fileName, expirySeconds = 60) {
  const path = `${companyId}/${category}/${fileName}`
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, expirySeconds)
  if (error) throw error
  return data?.signedUrl || null
}

export async function getSignedUrlByPath(path, expirySeconds = 60) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, expirySeconds)
  if (error) throw error
  return data?.signedUrl || null
}

export async function deleteFile(path) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([path])
  if (error) throw error
  return true
}

export async function listFiles(companyId) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list(companyId, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } })
  if (error) throw error
  return data || []
}
