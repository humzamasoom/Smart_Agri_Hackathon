import { useState } from 'react'
import { NextPage } from 'next'
import { useRouter } from 'next/router'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import Link from 'next/link'

// 1. IMPORT REACT QUERY & DEBOUNCE
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useDebounce } from 'use-debounce'
import { Spinner } from '../components/Spinner'

// 2. DEFINE THE DATA TYPES
interface MarketRate {
  product_id: number
  name: string
  category: string
  price: number
  date: string
  trend: 'up' | 'down' | 'flat'
}

interface ApiResponse {
  data: MarketRate[]
  total_count: number
}

// Helper for trend icons
const trendIcons = {
  up: 'arrow_upward',
  down: 'arrow_downward',
  flat: 'horizontal_rule',
}
const trendColors = {
  up: 'text-green-600',
  down: 'text-red-600',
  flat: 'text-gray-500',
}

// 3. DATA FETCHING FUNCTION
// We moved the fetch logic into its own async function
const fetchRates = async (
  page: number,
  perPage: number,
  search: string
): Promise<ApiResponse> => {
  const query = new URLSearchParams({
    page: String(page),
    perPage: String(perPage),
    search: search,
  })

  const response = await fetch(`/api/market-rates?${query.toString()}`)
  if (!response.ok) {
    throw new Error('Network response was not ok')
  }
  return response.json()
}

// 4. THE PAGE COMPONENT
const MarketRatesPage: NextPage = () => {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  // 5. STATE FOR FILTERS
  const [page, setPage] = useState(1)
  const [perPage] = useState(6)
  const [search, setSearch] = useState('')
  const [debouncedSearch] = useDebounce(search, 300) // 👈 Debounce

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  // 6. REACT QUERY HOOK
  // This replaces all our old useState and useEffect logic
  const { data, isLoading, isError, error, isFetching } = useQuery<ApiResponse, Error>({
    // The query key is an array that uniquely identifies this query
    // React Query automatically re-fetches when these values change
    queryKey: ['market-rates', page, debouncedSearch, perPage],
    // The query function
    queryFn: () => fetchRates(page, perPage, debouncedSearch),
    // This keeps data on screen while new data loads in the background
    placeholderData: keepPreviousData,
    // Only run query if user is authenticated
    enabled: !!user && !authLoading,
    refetchOnWindowFocus: false, // 👈 FIX - Prevent refetch on tab switch
  })

  // 7. RENDER STATES
  if (authLoading) {
    return <Spinner />
  }

  // This redirect must happen after authLoading is false
  if (!user) {
    router.push('/')
    return null
  }

  if (isError) {
    return <div className="flex h-screen items-center justify-center">Error: {error.message}</div>
  }

  const rates = data?.data || []
  const totalCount = data?.total_count || 0
  const totalPages = Math.ceil(totalCount / perPage)

  // 8. JSX RENDER (Converted from farmer-market-rates.html)
  return (
    <div className="relative flex h-auto min-h-screen w-full flex-row overflow-x-hidden bg-background-light font-display text-primary-darker dark:bg-background-dark dark:text-background-light">
      {/* === SIDEBAR === */}
      <aside className="hidden w-64 flex-col border-r border-secondary/50 bg-white dark:border-primary/30 dark:bg-primary-darker/50 lg:flex">
        <div className="flex items-center gap-3 border-b border-secondary/50 px-6 py-5 text-primary-darker dark:border-primary/30 dark:text-white">
          <span className="material-symbols-outlined text-3xl text-primary dark:text-secondary">agriculture</span>
          <h1 className="text-xl font-bold">SmartAgri</h1>
        </div>
        <div className="flex items-center gap-4 border-b border-secondary/50 px-6 py-5 text-primary-darker dark:border-primary/30 dark:text-white">
          <div
            className="aspect-square size-10 rounded-full bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage:
                'url("https://lh3.googleusercontent.com/aida-public/AB6AXuBKLyA5qWYoWVq7FXjQON9vvyYPkEuXI0aBB9Pg2RnKmSa5bQhau9NQAVQ11hB_SEZES2bJRBRcPrN2CQi765DuLEoMI3oNLBCvD9sE7gREGX_Bwrew5g0kDseAkNB_iIaX3Uz6bHcMhNHnqOvDmn60bydw6dQDuISP7R7p9oLngK0aqFtgXbDTLKjgkxHF5rTPnpkrq3B1RM4vvbnfG1NI1cT_s-eBzEEWlrdY4D89CQ5rUEUoxE9-2Kf4vomvtZYRlqu_Tsj5u3uq")',
            }}
          ></div>
          <div className="flex flex-col">
            <h2 className="text-base font-bold leading-tight text-primary-darker dark:text-white">{user?.email}</h2>
            <p className="text-xs text-primary dark:text-secondary">Farmer</p>
          </div>
        </div>
        <nav className="flex-1 space-y-2 p-4">
          <Link
            className="flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-primary hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/30"
            href="/dashboard"
          >
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </Link>
          <Link
            className="flex items-center gap-3 rounded-lg bg-secondary/30 px-4 py-2 text-sm font-bold text-primary-darker dark:bg-primary/50 dark:text-white"
            href="/market-rates"
          >
            <span className="material-symbols-outlined">monitoring</span>
            <span>Market Rates</span>
          </Link>
          <Link
            className="flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-primary hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/30"
            href="/analytics"
          >
            <span className="material-symbols-outlined">analytics</span>
            <span>Analytics</span>
          </Link>
          <Link
            className="flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-primary hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/30"
            href="/forum"
          >
            <span className="material-symbols-outlined">forum</span>
            <span>Community Forum</span>
          </Link>
        </nav>
        <div className="mt-auto border-t border-secondary/50 p-4 dark:border-primary/30">
          <Link
            className="flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-primary hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/30"
            href="#"
          >
            <span className="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-primary hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/30"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* === MAIN CONTENT === */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-secondary/50 px-6 py-3 dark:border-primary/30 md:px-10">
          <div className="flex items-center gap-4 text-primary-darker dark:text-white">
            <button className="flex h-10 w-10 max-w-[480px] cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-transparent text-sm font-bold leading-normal tracking-[0.015em] text-primary-darker hover:bg-secondary/20 dark:text-background-light dark:hover:bg-primary/50 lg:hidden">
              <span className="material-symbols-outlined text-2xl">menu</span>
            </button>
            <div className="hidden items-center gap-4 lg:flex">
              <h2 className="text-lg font-bold leading-tight tracking-[-0.015em] text-primary-darker dark:text-white">
                Farmer Portal
              </h2>
            </div>
          </div>
          <div className="hidden flex-1 justify-center gap-8 md:flex">
            <div className="flex items-center gap-9"></div>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex h-10 w-10 min-w-0 max-w-[480px] cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-transparent px-2.5 text-sm font-bold leading-normal tracking-[0.015em] text-primary-darker hover:bg-secondary/20 dark:text-background-light dark:hover:bg-primary/50">
              <span className="material-symbols-outlined text-xl">notifications</span>
            </button>
            <div
              className="aspect-square size-10 rounded-full bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage:
                  'url("https://lh3.googleusercontent.com/aida-public/AB6AXuBKLyA5qWYoWVq7FXjQON9vvyYPkEuXI0aBB9Pg2RnKmSa5bQhau9NQAVQ11hB_SEZES2bJRBRcPrN2CQi765DuLEoMI3oNLBCvD9sE7gREGX_Bwrew5g0kDseAkNB_iIaX3Uz6bHcMhNHnqOvDmn60bydw6dQDuISP7R7p9oLngK0aqFtgXbDTLKjgkxHF5rTPnpkrq3B1RM4vvbnfG1NI1cT_s-eBzEEWlrdY4D89CQ5rUEUoxE9-2Kf4vomvtZYRlqu_Tsj5u3uq")',
              }}
            ></div>
          </div>
        </header>

        <main className="flex-1 p-8">
          <div className="mx-auto w-full max-w-7xl">
            <h1 className="text-3xl font-bold leading-tight text-primary-darker dark:text-white">Daily Market Rates</h1>

            {/* Filters */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-3 lg:grid-cols-4">
              <div className="lg:col-span-3">
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-4 text-primary dark:text-secondary">
                    search
                  </span>
                  <input
                    className="h-12 w-full rounded-lg border border-secondary/50 bg-white py-3 pl-12 pr-4 text-primary-darker focus:border-primary focus:ring-1 focus:ring-primary dark:border-primary/30 dark:bg-primary-darker/50 dark:text-white"
                    placeholder="Search Item (e.g., Tomato)"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      setPage(1) // Reset to first page
                    }}
                  />
                  {/* INLINE LOADING SPINNER */}
                  {isFetching && (
                    <div className="absolute right-4 h-5 w-5 animate-spin rounded-full border-b-2 border-primary"></div>
                  )}
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-secondary/50 bg-white dark:border-primary/30 dark:bg-primary-darker/50">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-secondary/50 bg-secondary/10 dark:border-primary/30 dark:bg-primary/20">
                    <tr>
                      <th className="p-4 text-sm font-bold text-primary-darker dark:text-white">Item</th>
                      <th className="p-4 text-sm font-bold text-primary-darker dark:text-white">Price</th>
                      <th className="p-4 text-sm font-bold text-primary-darker dark:text-white">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-secondary/50 dark:divide-primary/30">
                    {/* Show initial loading state for the table only */}
                    {isLoading ? (
                      <tr>
                        <td colSpan={3} className="p-8 text-center text-primary dark:text-secondary">
                          Loading data...
                        </td>
                      </tr>
                    ) : rates.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-8 text-center text-primary dark:text-secondary">
                          No results found.
                        </td>
                      </tr>
                    ) : (
                      rates.map((item) => (
                        <tr key={item.product_id} className="hover:bg-secondary/5 dark:hover:bg-primary/10">
                          <td className="whitespace-nowrap p-4 font-medium text-primary-darker dark:text-white">
                            {item.name}
                          </td>
                          <td className="whitespace-nowrap p-4">
                            <div className="flex items-center gap-2 text-primary-darker dark:text-white">
                              <span>${item.price.toFixed(2)} / kg</span>
                              <span className={`material-symbols-outlined text-base ${trendColors[item.trend]}`}>
                                {trendIcons[item.trend]}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap p-4 text-primary dark:text-secondary">
                            {new Date(item.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between border-t border-secondary/50 p-4 dark:border-primary/30">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                  className="flex items-center gap-2 rounded-lg border border-secondary/50 px-4 py-2 text-sm font-medium text-primary-darker hover:bg-secondary/20 disabled:opacity-50 dark:border-primary/30 dark:text-white dark:hover:bg-primary/20"
                >
                  <span className="material-symbols-outlined text-base">chevron_left</span> Previous
                </button>
                <span className="text-sm text-primary-darker dark:text-white">
                  Page {page} of {totalPages || 1}
                </span>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= totalPages}
                  className="flex items-center gap-2 rounded-lg border border-secondary/50 px-4 py-2 text-sm font-medium text-primary-darker hover:bg-secondary/20 disabled:opacity-50 dark:border-primary/30 dark:text-white dark:hover:bg-primary/20"
                >
                  Next <span className="material-symbols-outlined text-base">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default MarketRatesPage
