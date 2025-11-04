import { useState } from 'react' // 👈 ADD
import type { AppProps } from 'next/app'
import { AuthProvider } from '../context/AuthContext'
import '../styles/globals.css'

// 1. IMPORT REACT QUERY
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'

function MyApp({ Component, pageProps }: AppProps) {
  // 2. CREATE A QUERY CLIENT
  const [queryClient] = useState(() => new QueryClient())

  return (
    // 3. WRAP THE APP
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Component {...pageProps} />
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default MyApp
