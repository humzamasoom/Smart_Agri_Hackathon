import { NextPage } from 'next'
import { useRouter } from 'next/router'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Spinner } from '../components/Spinner'
import { useProfile } from '../hooks/useProfile' // 👈 IMPORT NEW HOOK

// --- TYPE DEFINITIONS ---
interface UserData {
  email: string
  full_name: string
}

interface WeatherData {
  temp: number | string
  condition: string
  humidity: number | string
}

interface ChangeData {
  name: string
  change: number
}

interface PostData {
  title: string
  author: string
}

interface AdviceData {
  icon: string
  text: string
}

interface DashboardData {
  user: UserData
  dashboard: {
    regionName: string
    weather: WeatherData
    topRisers: ChangeData[]
    topFallers: ChangeData[]
    recentPosts: PostData[]
  }
}

// --- DATA FETCHING FUNCTIONS ---
const fetchDashboard = async (): Promise<DashboardData> => {
  const response = await fetch('/api/dashboard')
  if (!response.ok) throw new Error('Failed to fetch dashboard data')
  return response.json()
}

const fetchAdvice = async (): Promise<{ advice: AdviceData[] }> => {
  const response = await fetch('/api/advice')
  if (!response.ok) throw new Error('Failed to fetch advice')
  return response.json()
}

// --- THE PAGE COMPONENT (UPDATED) ---
const FarmerDashboard: NextPage = () => {
  const { user, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading } = useProfile() // 👈 USE NEW HOOK
  const router = useRouter()

  // 1. REACT QUERY for main data (Updated 'enabled' check)
  const { data, isLoading: dataLoading, isError, error } = useQuery<DashboardData, Error>({
    queryKey: ['dashboardData'],
    queryFn: fetchDashboard,
    enabled: !!user && !!profile && profile.role === 'farmer', // 👈 UPDATED
    refetchOnWindowFocus: false,
  })

  // 2. REACT QUERY for AI advice (Updated 'enabled' check)
  const { data: adviceData, isLoading: adviceLoading } = useQuery<{ advice: AdviceData[] }, Error>({
    queryKey: ['adviceData'],
    queryFn: fetchAdvice,
    enabled: !!user && !!profile && profile.role === 'farmer', // 👈 UPDATED
    refetchOnWindowFocus: false,
  })

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  // 3. RENDER STATES (UPDATED)
  if (authLoading || profileLoading) {
    return <Spinner />
  }

  // If user is not logged in, redirect to farmer login
  if (!user) {
    router.push('/')
    return null
  }

  // If user is logged in BUT IS an admin, redirect to admin dash
  if (profile?.role === 'admin') {
    router.push('/admin/dashboard') // Redirect admins
    return null
  }

  // If we are here, user is a farmer.
  if (dataLoading && !data) {
    return <Spinner />
  }

  if (isError) {
    return <div className="flex h-screen items-center justify-center">Error: {error.message}</div>
  }

  if (!data) {
    return <div className="flex h-screen items-center justify-center">No data found.</div>
  }

  const advice = adviceData?.advice || []

  // JSX RENDER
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
            <h2 className="text-base font-bold leading-tight text-primary-darker dark:text-white">{data.user.full_name}</h2>
            <p className="text-xs text-primary dark:text-secondary">Farmer</p>
          </div>
        </div>
        <nav className="flex-1 space-y-2 p-4">
          <Link
            className="flex items-center gap-3 rounded-lg bg-secondary/30 px-4 py-2 text-sm font-bold text-primary-darker dark:bg-primary/50 dark:text-white"
            href="/dashboard"
          >
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </Link>
          <Link
            className="flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-primary hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/30"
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
        <div className="mt-6 flex flex-wrap justify-between gap-3 p-4 px-6 md:px-10">
          <div className="flex min-w-72 flex-col gap-2">
            <p className="text-4xl font-black leading-tight tracking-[-0.033em] text-primary-darker dark:text-white">
              Dashboard
            </p>
            <p className="text-base font-normal leading-normal text-primary dark:text-secondary">
              A quick summary of the most critical daily information.
            </p>
          </div>
        </div>
        <main className="grid grid-cols-1 gap-6 p-4 px-6 md:px-10 lg:grid-cols-3">
          {/* === LEFT COLUMN === */}
          <div className="flex flex-col gap-6 lg:col-span-2">
            {/* Weather Card */}
            <div className="flex flex-col items-stretch justify-start rounded-xl border border-secondary/50 bg-white p-6 transition-shadow hover:shadow-lg dark:border-primary/30 dark:bg-primary-darker/50 dark:hover:shadow-primary/10 md:flex-row">
              <div className="flex w-full items-center justify-center text-secondary dark:text-highlight md:w-1/3">
                <span className="material-symbols-outlined !text-9xl">partly_cloudy_day</span>
              </div>
              <div className="flex w-full flex-col items-start justify-center gap-1 py-4 text-center md:w-2/3 md:pl-6 md:text-left">
                <p className="w-full text-sm font-medium leading-normal text-primary dark:text-secondary">
                  Today's Weather: {data.dashboard.regionName}
                </p>
                <p className="w-full text-6xl font-bold leading-tight tracking-[-0.015em] text-primary-darker dark:text-white">
                  {data.dashboard.weather.temp}°C
                </p>
                <div className="mt-2 flex w-full flex-col gap-1">
                  <p className="text-base font-normal leading-normal text-primary-darker dark:text-background-light">
                    {data.dashboard.weather.condition}
                  </p>
                  <p className="text-base font-normal leading-normal text-primary dark:text-secondary">
                    Humidity: {data.dashboard.weather.humidity}%
                  </p>
                </div>
              </div>
            </div>
            {/* Risers & Fallers */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Top Price Risers */}
              <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 transition-shadow hover:shadow-lg dark:border-primary/30 dark:bg-primary-darker/50 dark:hover:shadow-primary/10">
                <p className="text-base font-bold leading-normal text-primary-darker dark:text-white">Top Price Risers</p>
                <div className="flex flex-col gap-3">
                  {data.dashboard.topRisers.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <p className="text-lg font-medium tracking-light text-primary-darker dark:text-background-light">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                        <span className="material-symbols-outlined !text-base">arrow_upward</span>
                        <p className="text-base font-medium">+{item.change}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {/* Top Price Fallers */}
              <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 transition-shadow hover:shadow-lg dark:border-primary/30 dark:bg-primary-darker/50 dark:hover:shadow-primary/10">
                <p className="text-base font-bold leading-normal text-primary-darker dark:text-white">Top Price Fallers</p>
                <div className="flex flex-col gap-3">
                  {data.dashboard.topFallers.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <p className="text-lg font-medium tracking-light text-primary-darker dark:text-background-light">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1 text-red-600 dark:text-red-400">
                        <span className="material-symbols-outlined !text-base">arrow_downward</span>
                        <p className="text-base font-medium">{item.change}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* === RIGHT COLUMN === */}
          <div className="flex flex-col gap-6 lg:col-span-1">
            {/* Smart Advice */}
            <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 transition-shadow hover:shadow-lg dark:border-primary/30 dark:bg-primary-darker/50 dark:hover:shadow-primary/10">
              <p className="text-base font-bold leading-normal text-primary-darker dark:text-white">
                Today's Smart Advice
              </p>
              <ul className="flex flex-col gap-4">
                {adviceLoading ? (
                  // Skeleton loading state
                  [...Array(3)].map((_, i) => (
                    <li key={i} className="flex gap-4 animate-pulse">
                      <div className="mt-1 size-8 shrink-0 rounded-full bg-secondary/20 dark:bg-primary/50"></div>
                      <div className="flex-1 flex-col justify-center">
                        <div className="h-4 w-full rounded bg-secondary/20 dark:bg-primary/50"></div>
                        <div className="mt-1 h-4 w-3/4 rounded bg-secondary/20 dark:bg-primary/50"></div>
                      </div>
                    </li>
                  ))
                ) : (
                  // Real advice
                  advice.map((item, i) => (
                    <li key={i} className="flex gap-4">
                      <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-primary dark:bg-primary/50 dark:text-secondary">
                        <span className="material-symbols-outlined !text-lg">{item.icon}</span>
                      </div>
                      <div className="flex flex-1 flex-col justify-center">
                        <p className="text-sm font-medium leading-normal text-primary-darker dark:text-background-light">
                          {item.text}
                        </p>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </div>
            {/* Community Posts */}
            <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 transition-shadow hover:shadow-lg dark:border-primary/30 dark:bg-primary-darker/50 dark:hover:shadow-primary/10">
              <p className="text-base font-bold leading-normal text-primary-darker dark:text-white">
                Recent Community Posts
              </p>
              <div className="flex flex-col gap-4">
                {data.dashboard.recentPosts.map((post) => (
                  <div key={post.title} className="flex flex-col">
                    <p className="text-sm font-medium leading-normal text-primary-darker dark:text-background-light">
                      {post.title}
                    </p>
                    <p className="text-xs font-normal leading-normal text-primary dark:text-secondary">by {post.author}</p>
                  </div>
                ))}
              </div>
              <Link
                href="/forum"
                className="mt-2 flex h-10 w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-primary px-4 text-sm font-bold leading-normal tracking-[0.015em] text-white hover:bg-primary-darker dark:bg-secondary dark:text-primary-darker dark:hover:bg-highlight"
              >
                <span className="truncate">View All</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default FarmerDashboard
