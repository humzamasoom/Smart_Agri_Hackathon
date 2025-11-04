import { useState } from 'react'
import { NextPage } from 'next'
import { useRouter } from 'next/router'
import { useAuth } from '../context/AuthContext'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Spinner } from '../components/Spinner'
import { useProfile } from '../hooks/useProfile'
import { supabase } from '../lib/supabaseClient'

// Import Chart.js Components
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

// 1. DEFINE TYPES
interface Product {
  id: number
  name: string
  category: string
}

interface ChartData {
  labels: string[]
  datasets: any[]
}

// 2. DATA FETCHING
// Fetch all products for the multi-select dropdown
const fetchAllProducts = async (): Promise<Product[]> => {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, category')
    .order('name', { ascending: true })
  if (error) throw new Error('Could not fetch products.')
  return data || []
}

// Fetch chart data based on selected products
const fetchChartData = async (productIds: number[]): Promise<ChartData> => {
  if (productIds.length === 0) return { labels: [], datasets: [] }

  const productsParam = productIds.join(',')
  const response = await fetch(`/api/analytics/price-trend?products=${productsParam}`)

  if (!response.ok) throw new Error('Failed to fetch chart data.')
  return response.json()
}

// 3. CHART OPTIONS
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top' as const,
      labels: {
        color: '#4C763B',
      },
    },
    title: {
      display: true,
      text: '7-Day Price Trend (Per Item)',
      color: '#043915',
    },
    tooltip: {
      callbacks: {
        label: (context: any) => {
          let label = context.dataset.label || '';
          if (label) {
            label += ': ';
          }
          if (context.parsed.y !== null) {
            label += `$${context.parsed.y.toFixed(2)}`;
          }
          return label;
        }
      }
    }
  },
  scales: {
    y: {
      title: {
        display: true,
        text: 'Price ($ / kg)',
        color: '#043915',
      },
      ticks: {
        color: '#043915',
      }
    },
    x: {
      ticks: {
        color: '#043915',
      }
    }
  }
}

// 4. THE PAGE COMPONENT
const AnalyticsPage: NextPage = () => {
  const { user, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading } = useProfile()
  const router = useRouter()

  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([1]) // Default to Tomato (ID 1)

  // 5. QUERY FOR ALL PRODUCTS (Dropdown content)
  const { data: allProducts, isLoading: productsLoading } = useQuery<Product[], Error>({
    queryKey: ['allProducts'],
    queryFn: fetchAllProducts,
    enabled: !!user,
    staleTime: Infinity,
  })

  // 6. QUERY FOR CHART DATA (Re-runs when selectedProductIds changes)
  const { data: chartData, isLoading: chartLoading } = useQuery<ChartData, Error>({
    queryKey: ['priceTrend', selectedProductIds],
    queryFn: () => fetchChartData(selectedProductIds),
    enabled: selectedProductIds.length > 0,
    refetchOnWindowFocus: false,
  })

  // 7. AUTH AND REDIRECT
  if (authLoading || profileLoading) return <Spinner />
  if (!user) { router.push('/'); return null }
  if (profile?.role === 'admin') { router.push('/admin/dashboard'); return null }

  const handleProductToggle = (id: number) => {
    setSelectedProductIds(prev =>
      prev.includes(id)
        ? prev.filter(pid => pid !== id) // Remove if already exists
        : [...prev, id] // Add if new
    )
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const isLoading = productsLoading || chartLoading

  // 8. JSX RENDER
  return (
    <div className="flex h-screen w-full flex-col bg-background-light font-display dark:bg-background-dark">
      {/* === SIDEBAR === */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="flex min-w-[240px] flex-col gap-2 bg-white px-6 py-4 dark:bg-primary-darker/50 lg:border-r lg:border-secondary/50 dark:lg:border-primary/30">
          <div className="flex items-center gap-3 py-3 text-primary-darker dark:text-white">
            <div className="size-8">
              <svg fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                <path d="M24 4C25.7818 14.2173 33.7827 22.2182 44 24C33.7827 25.7818 25.7818 33.7827 24 44C22.2182 33.7827 14.2173 25.7818 4 24C14.2173 22.2182 22.2182 14.2173 24 4Z" fill="currentColor"></path>
              </svg>
            </div>
            <h2 className="text-lg font-bold">SmartAgri</h2>
          </div>

          <nav className="flex flex-col gap-2 mt-2">
            <Link href="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2 text-primary-darker hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/50">
              <span className="material-symbols-outlined">home</span>
              <span>Dashboard</span>
            </Link>
            <Link href="/market-rates" className="flex items-center gap-3 rounded-lg px-3 py-2 text-primary-darker hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/50">
              <span className="material-symbols-outlined">shopping_cart</span>
              <span>Market Rates</span>
            </Link>
            <Link href="/analytics" className="flex items-center gap-3 rounded-lg bg-secondary/40 px-3 py-2 text-primary-darker dark:bg-primary/50 dark:text-white">
              <span className="material-symbols-outlined">analytics</span>
              <span>Analytics</span>
            </Link>
            <Link href="/forum" className="flex items-center gap-3 rounded-lg px-3 py-2 text-primary-darker hover:bg-secondary/20 dark:text-secondary dark:hover:bg-primary/50">
              <span className="material-symbols-outlined">forum</span>
              <span>Community Forum</span>
            </Link>
          </nav>

          <div className="mt-auto border-t border-secondary/50 pt-4 dark:border-primary/30">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-primary-darker hover:bg-red-100 dark:text-secondary dark:hover:bg-red-900/30"
            >
              <span className="material-symbols-outlined">logout</span>
              <span>Log Out</span>
            </button>
          </div>
        </aside>

        {/* === MAIN CONTENT === */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-solid border-secondary/50 px-6 py-3 dark:border-primary/30">
            <h2 className="text-primary-darker dark:text-white text-lg font-bold">Farmer Portal</h2>
          </header>
          
          <div className="p-4 px-6 md:px-10 mt-6">
            <h1 className="text-4xl font-black text-primary-darker dark:text-white">Price Analytics</h1>
            <p className="text-base text-primary dark:text-secondary">Track 7-day price trends for key crops in your region.</p>
          </div>

          <main className="p-4 px-6 md:px-10">
            <div className="flex flex-col gap-6 rounded-xl border border-secondary/50 bg-white p-6 shadow-lg dark:border-primary/30 dark:bg-primary-darker/50">
              
              {/* Product Selection */}
              <h3 className="text-lg font-bold text-primary-darker dark:text-white">Select Crops to Compare</h3>
              <div className="flex flex-wrap gap-3">
                {allProducts?.map(product => (
                  <button
                    key={product.id}
                    onClick={() => handleProductToggle(product.id)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      selectedProductIds.includes(product.id)
                        ? 'bg-primary text-white hover:bg-primary-darker'
                        : 'bg-secondary/50 text-primary-darker hover:bg-secondary'
                    }`}
                    disabled={isLoading}
                  >
                    {product.name}
                  </button>
                ))}
              </div>

              {/* Chart Area */}
              <div className="h-[400px] w-full mt-4">
                {isLoading ? (
                  <div className="flex h-full items-center justify-center text-primary-darker dark:text-secondary">
                    Loading chart data...
                  </div>
                ) : selectedProductIds.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-primary-darker dark:text-secondary">
                    Select one or more crops to display the trend.
                  </div>
                ) : chartData ? (
                  <Line data={chartData} options={chartOptions as any} />
                ) : (
                  <div className="flex h-full items-center justify-center text-red-500">
                    Error loading data or no prices found for this period.
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

export default AnalyticsPage

