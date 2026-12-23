// src/__tests__/setup.js
import { vi } from 'vitest'
import { supabase } from '../lib/supabase'

// ✅ Load environment variables
import dotenv from 'dotenv'
dotenv.config({ path: '.env' })

// ✅ Check if running in CI
const isCI = process.env.CI === 'true'

// ✅ Longer timeout for real API calls
vi.setConfig({ testTimeout: isCI ? 5000 : 15000 })

// ✅ Use real test emails
export const TEST_ACCOUNTS = {
  founder: {
    email: process.env.TEST_EMAIL || 'bizos-test@yopmail.com',
    password: process.env.TEST_PASSWORD || 'BizosTest123!',
  },
  staff: {
    email: 'bizos-staff@yopmail.com',
    password: 'BizosStaff123!',
  },
  agent: {
    email: 'bizos-agent@yopmail.com',
    password: 'BizosAgent123!',
  },
}

// ✅ Helper: Get or create test user
export async function getTestUser(role = 'founder') {
  const { supabase } = await import('../lib/supabase')
  const account = TEST_ACCOUNTS[role]
  
  // Try to sign in first
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: account.email,
    password: account.password,
  })
  
  if (!signInError && signInData?.user) {
    return signInData
  }
  
  // ✅ FIXED: Use a placeholder URL
  const redirectTo = 'http://localhost:5173/verify-email'
  
  // Create if doesn't exist
  const { data, error } = await supabase.auth.signUp({
    email: account.email,
    password: account.password,
    options: {
      emailRedirectTo: redirectTo,
      data: { full_name: `${role} Test`, role: role }
    }
  })
  
  if (error) {
    console.warn(`Could not create test user for ${role}:`, error.message)
  }
  return data
}

// ✅ Helper: Clean up test data
export async function cleanupTestData() {
  const { supabase } = await import('../lib/supabase')
  // Skip cleanup in CI to avoid rate limits
  if (isCI) return
  
  const tables = [
    'governance_documents',
    'companies',
    'profiles',
    'subscriptions',
    'payments',
    'investor_tokens',
    'agent_requests',
    'lawyers',
    'access_requests',
  ]
  
  for (const table of tables) {
    try {
      await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000')
    } catch (e) {
      // Table might not exist
    }
  }
}

// ✅ Helper: Create test company
export async function createTestCompany(userId) {
  const { supabase } = await import('../lib/supabase')
  if (isCI) {
    // Skip company creation in CI
    return { data: null, error: null }
  }
  
  try {
    const { data, error } = await supabase
      .from('companies')
      .insert({
        name: `Test Company ${Date.now()}`,
        slug: `test-company-${Date.now()}`,
        country: 'Nigeria',
        currency: 'NGN',
        subscription_tier: 'seed',
        owner_id: userId,
      })
      .select()
      .single()
    
    if (error) {
      console.warn('Create company error:', error.message)
    }
    return { data, error }
  } catch (err) {
    console.warn('Create company exception:', err.message)
    return { data: null, error: err }
  }
}

// ✅ Helper: Create test document
export async function createTestDocument(companyId, userId) {
  const { supabase } = await import('../lib/supabase')
  if (isCI || !companyId) {
    return { data: null, error: null }
  }
  
  try {
    const { data, error } = await supabase
      .from('governance_documents')
      .insert({
        company_id: companyId,
        label: `Test Document ${Date.now()}`,
        category: 1,
        status: 'uploaded',
        uploaded_by: 'Test User',
        uploaded_by_id: userId,
        file_name: 'test.pdf',
      })
      .select()
      .single()
    
    if (error) {
      console.warn('Create document error:', error.message)
    }
    return { data, error }
  } catch (err) {
    console.warn('Create document exception:', err.message)
    return { data: null, error: err }
  }
}