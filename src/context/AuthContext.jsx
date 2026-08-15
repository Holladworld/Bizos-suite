import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) return { user: null, profile: null, company: null, role: null, isLoading: true }
  return ctx
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [company, setCompany] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchProfile = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) return null
    return data
  }, [])

  const fetchCompany = useCallback(async (companyId) => {
    if (!companyId) return null
    const { data } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .maybeSingle()
    return data
  }, [])

  const ensureStaffProfileFromInvite = useCallback(async (authUser, existingProfile = null) => {
    if (!authUser || existingProfile) return existingProfile
    const email = authUser.email?.toLowerCase()
    if (!email) return null

    const { data: invite } = await supabase
      .from('staff')
      .select('company_id, role, name')
      .ilike('email', email)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!invite?.company_id) return null

    const { data: created } = await supabase
      .from('profiles')
      .upsert({
        id: authUser.id,
        email: authUser.email,
        full_name: invite.name || authUser.user_metadata?.full_name || null,
        company_id: invite.company_id,
        role: invite.role || 'staff',
        onboarding_complete: true,
      })
      .select('*')
      .single()

    return created || null
  }, [])

  const refreshProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setUser(null); setProfile(null); setCompany(null)
      return
    }
    setUser(user)
    let p = await fetchProfile(user.id)
    p = await ensureStaffProfileFromInvite(user, p) || p
    setProfile(p)
    if (p?.company_id) {
      const c = await fetchCompany(p.company_id)
      setCompany(c)
    }
  }, [fetchProfile, fetchCompany, ensureStaffProfileFromInvite])

  useEffect(() => {
    let mounted = true

    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!mounted) return
      if (session?.user) {
        setUser(session.user)
        let p = await fetchProfile(session.user.id)
        p = await ensureStaffProfileFromInvite(session.user, p) || p
        if (!mounted) return
        setProfile(p)
        if (p?.company_id) {
          const c = await fetchCompany(p.company_id)
          if (!mounted) return
          setCompany(c)
        }
      }
      setIsLoading(false)
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      (async () => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          setUser(null); setProfile(null); setCompany(null)
          return
        }
        if (event === 'PASSWORD_RECOVERY') {
          setUser(session.user)
        }
        setUser(session.user)
        let p = await fetchProfile(session.user.id)
        p = await ensureStaffProfileFromInvite(session.user, p) || p
        setProfile(p)
        if (p?.company_id) {
          const c = await fetchCompany(p.company_id)
          setCompany(c)
        }
      })()
    })

    return () => { mounted = false; subscription?.unsubscribe() }
  }, [fetchProfile, fetchCompany, ensureStaffProfileFromInvite])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null); setProfile(null); setCompany(null)
  }, [])

  const value = {
    user,
    profile,
    company,
    role: profile?.role || null,
    isLoading,
    signOut,
    refreshProfile,
    onboardingComplete: profile?.onboarding_complete || false,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
