import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

interface Profile {
  role: 'farmer' | 'admin' | null
  region_id: number | null
  full_name: string | null
}

export const useProfile = () => {
  const { user, loading: authLoading } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authLoading) return // Wait for auth to finish

    if (!user) {
      // No user, stop loading
      setLoading(false)
      return
    }

    // User is logged in, fetch their profile
    setLoading(true)
    supabase
      .from('profiles')
      .select('role, region_id, full_name')
      .eq('id', user.id)
      .single()
      .then(({ data, error }) => {
        if (!error && data) {
          setProfile(data as Profile)
        } else {
          console.error('Error fetching profile:', error?.message)
        }
        setLoading(false)
      })
  }, [user, authLoading])

  return { profile, loading: authLoading || loading }
}

