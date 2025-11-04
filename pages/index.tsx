import { useState, useEffect } from 'react'
import { NextPage } from 'next'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useRouter } from 'next/router'
import { useProfile } from '../hooks/useProfile'
import Link from 'next/link'
import { Spinner } from '../components/Spinner'

const FarmerSignIn: NextPage = () => {
  const { user, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading } = useProfile()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Redirect Logic
  useEffect(() => {
    if (authLoading || profileLoading) return

    if (user) {
      if (profile?.role === 'admin') {
        router.push('/admin/dashboard')
      } else {
        router.push('/dashboard')
      }
    }
  }, [user, profile, authLoading, profileLoading, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('Signing in...')
    setIsSubmitting(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setMessage(`❌ Error: ${error.message}`)
    } else {
      setMessage('✅ Login successful! Redirecting...')
      // No need to redirect here, the useEffect will handle it
    }
    setIsSubmitting(false)
  }

  // Theme variables based on farmer-signin.html
  const theme = {
    primary: 'bg-[#4C763B] hover:bg-[#4C763B]/90',
    text: 'text-[#043915]',
    border: 'border-[#B0CE88]',
    placeholder: 'placeholder:text-[#4C763B]/60',
    bg: 'bg-[#eef3f0] dark:bg-[#152210]',
  }

  if (authLoading || profileLoading || user) {
    // Use Spinner while checking session and profile for redirects
    return <Spinner />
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
            <p className="text-2xl font-bold leading-tight tracking-[-0.033em]">Farmer Portal Sign In</p>
            <p className="text-sm opacity-70 mt-1">Smart Agriculture Market Tracker</p>
          </div>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleLogin}>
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
          <div className="flex justify-end mt-2">
            {/* Link for Forgot Password - needs a new page/function later */}
            <a className="text-sm font-medium text-primary hover:underline" href="#">Forgot Password?</a>
          </div>
          <div className="mt-4">
            <button 
              className={`flex h-12 w-full items-center justify-center rounded-lg px-4 text-base font-bold text-white transition-colors ${theme.primary} disabled:opacity-50`}
              type="submit"
              disabled={isSubmitting}
            >
              <span className="truncate">{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </div>
        </form>
        
        {message && <p className={`mt-4 text-center text-sm font-bold ${message.startsWith('Error') ? 'text-red-500' : 'text-green-600'}`}>{message}</p>}
        <div className="mt-6 text-center">
          <p className={`text-sm font-normal ${theme.text} dark:text-white`}>
            Don't have an account?
            <Link href="/signup" className="font-bold text-primary hover:underline ml-1">Sign Up</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default FarmerSignIn
