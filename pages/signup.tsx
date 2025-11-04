import { useState, useEffect } from 'react'
import { NextPage } from 'next'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

// Fetch regions once for the dropdown
const fetchRegions = async () => {
  const { data, error } = await supabase.from('regions').select('id, name').order('id')
  if (error) throw new Error('Could not fetch regions.')
  return data
}

interface Region {
  id: number
  name: string
}

const FarmerSignUp: NextPage = () => {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [regionId, setRegionId] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch regions for the dropdown
  const { data: regions, isLoading: regionsLoading } = useQuery<Region[], Error>({
    queryKey: ['signupRegions'],
    queryFn: fetchRegions,
    staleTime: Infinity,
  })

  // Redirect logged-in users away
  useEffect(() => {
    if (!authLoading && user) {
      router.push('/dashboard')
    }
  }, [user, authLoading, router])

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')

    if (password !== confirmPassword) {
      setMessage('Error: Passwords do not match.')
      return
    }
    if (!regionId) {
      setMessage('Error: Please select your region.')
      return
    }

    setIsSubmitting(true)

    // Supabase sign-up call
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Pass required metadata for our profiles table trigger
        data: {
          full_name: fullName,
          region_id: regionId,
        },
      },
    })

    if (error) {
      setMessage(`❌ Error: ${error.message}`)
    } else {
      setMessage('✅ Success! Check your email for a confirmation link to activate your account.')
      setEmail('')
      setPassword('')
      setConfirmPassword('')
    }

    setIsSubmitting(false)
  }

  // Theme variables based on farmer-signup.html
  const theme = {
    primary: 'bg-[#4C763B] hover:bg-[#4C763B]/90',
    bg: 'bg-[#eef3f0] dark:bg-[#152210]',
    text: 'text-[#043915]',
    border: 'border-[#B0CE88]',
    placeholder: 'placeholder:text-[#4C763B]/60',
  }

  if (authLoading || user) {
    return <div className={`flex min-h-screen items-center justify-center ${theme.bg}`}>Loading...</div>
  }

  return (
    <div className={`relative flex min-h-screen w-full flex-col items-center justify-center p-4 font-display ${theme.bg}`}>
      <div className={`w-full max-w-md rounded-xl bg-white p-8 shadow-lg dark:bg-background-dark/50 ${theme.text} dark:text-white`}>
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className={`flex items-center gap-3 ${theme.text} dark:text-white`}>
            <div className="size-8">
              <svg fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                <path d="M24 4C25.7818 14.2173 33.7827 22.2182 44 24C33.7827 25.7818 25.7818 33.7827 24 44C22.2182 33.7827 14.2173 25.7818 4 24C14.2173 22.2182 22.2182 14.2173 24 4Z" fill="currentColor"></path>
              </svg>
            </div>
            <h2 className="text-2xl font-bold leading-tight tracking-[-0.015em]">SmartAgri</h2>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold leading-tight tracking-[-0.033em]">Create Your Account</p>
            <p className="text-sm opacity-70 mt-1">Join the Smart Agriculture community</p>
          </div>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSignUp}>
          <label className="flex flex-col w-full">
            <p className="pb-2 text-sm font-medium leading-normal">Full Name</p>
            <input className={`form-input h-12 w-full rounded-lg border ${theme.border} bg-white px-4 text-base ${theme.placeholder} focus:border-primary focus:ring-primary/50 focus:ring-2`} 
              placeholder="Enter your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </label>
          
          <label className="flex flex-col w-full">
            <p className="pb-2 text-sm font-medium leading-normal">Email Address</p>
            <input className={`form-input h-12 w-full rounded-lg border ${theme.border} bg-white px-4 text-base ${theme.placeholder} focus:border-primary focus:ring-primary/50 focus:ring-2`} 
              placeholder="Enter your email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          
          <label className="flex flex-col w-full">
            <p className="pb-2 text-sm font-medium leading-normal">Password</p>
            <input className={`form-input h-12 w-full rounded-lg border ${theme.border} bg-white px-4 text-base ${theme.placeholder} focus:border-primary focus:ring-primary/50 focus:ring-2`} 
              placeholder="Enter your password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          
          <label className="flex flex-col w-full">
            <p className="pb-2 text-sm font-medium leading-normal">Confirm Password</p>
            <input className={`form-input h-12 w-full rounded-lg border ${theme.border} bg-white px-4 text-base ${theme.placeholder} focus:border-primary focus:ring-primary/50 focus:ring-2`} 
              placeholder="Confirm your password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          </label>
          
          <label className="flex flex-col w-full">
            <p className="pb-2 text-sm font-medium leading-normal">Region/City</p>
            <div className="relative flex items-center">
              <select 
                className={`form-select h-12 w-full appearance-none rounded-lg border ${theme.border} bg-white px-4 text-base focus:border-primary focus:ring-primary/50 focus:ring-2 ${theme.text}`} 
                value={regionId} 
                onChange={(e) => setRegionId(e.target.value)} 
                disabled={regionsLoading}
                required
              >
                <option value="" disabled>
                  {regionsLoading ? 'Loading Regions...' : 'Select your region'}
                </option>
                {regions?.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.name}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined pointer-events-none absolute right-3 text-[#4C763B]" data-icon="arrow_drop_down">arrow_drop_down</span>
            </div>
          </label>
          
          <div className="mt-4">
            <button 
              className={`flex h-12 w-full items-center justify-center rounded-lg px-4 text-base font-bold text-white transition-colors ${theme.primary} disabled:opacity-50`}
              type="submit"
              disabled={isSubmitting}
            >
              <span className="truncate">{isSubmitting ? 'Processing...' : 'Sign Up'}</span>
            </button>
          </div>
        </form>
        
        {message && <p className={`mt-4 text-center text-sm font-bold ${message.startsWith('Error') ? 'text-red-500' : 'text-green-600'}`}>{message}</p>}
        
        <div className="mt-6 text-center">
          <p className={`text-sm font-normal ${theme.text} dark:text-white`}>
            Already have an account?
            <Link href="/" className="font-bold text-primary hover:underline ml-1">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default FarmerSignUp

