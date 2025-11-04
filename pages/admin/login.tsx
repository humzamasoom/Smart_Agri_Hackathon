import { useState, useEffect } from 'react'
import { NextPage } from 'next'
import { useRouter } from 'next/router'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'

const AdminLoginPage: NextPage = () => {
  const { user, loading } = useAuth()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  // Redirect if user is already logged in
  useEffect(() => {
    if (!loading && user) {
      // We can't check role here easily, so we just redirect
      // The dashboard page itself will do the final role check
      router.push('/admin/dashboard')
    }
  }, [user, loading, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('Signing in...')

    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    })

    if (error) {
      setMessage(`❌ Error: ${error.message}`)
    } else {
      setMessage(`✅ Login successful! Redirecting...`)
      // On success, redirect to the admin dashboard
      router.push('/admin/dashboard')
    }
  }

  // Use the theme from the admin sign-in HTML
  const theme = {
    bg: 'bg-[#F0F5F0] dark:bg-[#101810]',
    card: 'bg-white dark:bg-gray-800',
    text: 'text-gray-900 dark:text-white',
    textSecondary: 'text-gray-500 dark:text-gray-400',
    textInput: 'text-gray-900 dark:text-white',
    border: 'border-gray-300 dark:border-gray-600',
    inputBg: 'bg-white dark:bg-gray-700',
    primary: 'text-[#1A5D1A]',
    primaryButton: 'bg-[#1A5D1A] hover:bg-[#1A5D1A]/90',
  }

  if (loading || user) {
    // Show a simple loading screen while checking auth
    return (
      <div className={`flex min-h-screen items-center justify-center ${theme.bg}`}>
        <p className={theme.text}>Loading...</p>
      </div>
    )
  }

  return (
    <div className={`relative flex min-h-screen w-full flex-col items-center justify-center p-4 font-display ${theme.bg}`}>
      <div className={`w-full max-w-md rounded-xl p-8 shadow-lg ${theme.card}`}>
        {/* Header Section */}
        <div className="mb-8 flex flex-col items-center gap-4">
          <div className={`flex items-center gap-3 ${theme.primary}`}>
            <div className="size-8">
              <svg fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M24 4C25.7818 14.2173 33.7827 22.2182 44 24C33.7827 25.7818 25.7818 33.7827 24 44C22.2182 33.7827 14.2173 25.7818 4 24C14.2173 22.2182 22.2182 14.2173 24 4Z"
                  fill="currentColor"
                ></path>
              </svg>
            </div>
            <h2 className={`text-2xl font-bold leading-tight tracking-[-0.015em] ${theme.text}`}>SmartAgri</h2>
          </div>
          <div className="text-center">
            <p className={`text-2xl font-bold leading-tight tracking-[-0.033em] ${theme.text}`}>Admin Portal Sign In</p>
            <p className={`mt-1 text-sm ${theme.textSecondary}`}>Smart Agriculture Market Tracker</p>
          </div>
        </div>

        {/* Form */}
        <form className="flex flex-col gap-4" onSubmit={handleLogin}>
          <div className="flex flex-col">
            <label className="flex w-full flex-col">
              <p className="pb-2 text-sm font-medium leading-normal text-gray-700 dark:text-gray-300">Email Address</p>
              <input
                className={`form-input h-12 w-full rounded-lg border px-4 text-base placeholder:text-gray-400 focus:border-[#1A5D1A] focus:outline-0 focus:ring-2 focus:ring-[#1A5D1A]/50 ${theme.border} ${theme.inputBg} ${theme.textInput}`}
                placeholder="Enter your email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="flex flex-col">
            <label className="flex w-full flex-col">
              <p className="pb-2 text-sm font-medium leading-normal text-gray-700 dark:text-gray-300">Password</p>
              <div className="relative flex items-center">
                <input
                  className={`form-input h-12 w-full rounded-lg border px-4 pr-10 text-base placeholder:text-gray-400 focus:border-[#1A5D1A] focus:outline-0 focus:ring-2 focus:ring-[#1A5D1A]/50 ${theme.border} ${theme.inputBg} ${theme.textInput}`}
                  placeholder="Enter your password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <span className="material-symbols-outlined absolute right-3 cursor-pointer text-gray-400 dark:text-gray-500">
                  visibility_off
                </span>
              </div>
            </label>
          </div>
          <div className="mt-4">
            <button
              type="submit"
              className={`flex h-12 w-full items-center justify-center rounded-lg px-4 text-base font-bold text-white transition-colors ${theme.primaryButton}`}
            >
              <span className="truncate">Sign In</span>
            </button>
          </div>
          {message && <p className="mt-4 text-center text-sm">{message}</p>}
        </form>
      </div>
    </div>
  )
}

export default AdminLoginPage

