import { NextPage } from 'next'
import { useRouter } from 'next/router'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Spinner } from '../../components/Spinner'
import { useProfile } from '../../hooks/useProfile'
import { useState } from 'react'
import Link from 'next/link'
import ProductModal from '../../components/ProductModal'

// 1. DEFINE ALL DATA TYPES
interface AdminStats {
  totalItems: number
  totalFarmers: number
  avgTomatoPrice: number
}

interface Product {
  id: number
  name: string
  category: string
}

interface WeeklyAvg {
  name: string
  avg_price: number
  trend_pct: number
}

// 2. DATA FETCHING FUNCTIONS
const fetchAdminStats = async (): Promise<AdminStats> => {
  const res = await fetch('/api/admin/stats')
  if (!res.ok) throw new Error('Failed to fetch stats')
  return res.json()
}

const fetchProducts = async (): Promise<Product[]> => {
  const res = await fetch('/api/admin/products')
  if (!res.ok) throw new Error('Failed to fetch products')
  return res.json()
}

const fetchWeeklyAverages = async (): Promise<WeeklyAvg[]> => {
  const res = await fetch('/api/admin/weekly-averages?category=vegetable')
  if (!res.ok) throw new Error('Failed to fetch weekly averages')
  return res.json()
}

// 3. THE PAGE COMPONENT
const AdminDashboard: NextPage = () => {
  const { user, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading } = useProfile()
  const router = useRouter()
  const queryClient = useQueryClient() // For invalidating cache after mutation

  // State for the upload form
  const [productId, setProductId] = useState('')
  const [price, setPrice] = useState('')
  const [regionId, setRegionId] = useState('1') // Default to Punjab

  // 🚀 MODAL STATE (For Add/Edit Product)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null) // null means ADD mode

  // 4. DATA QUERIES (RUN IN PARALLEL)
  const isAdmin = !!user && !!profile && profile.role === 'admin'

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats, Error>({
    queryKey: ['adminStats'],
    queryFn: fetchAdminStats,
    enabled: isAdmin,
    refetchOnWindowFocus: false,
  })

  const { data: products, isLoading: productsLoading } = useQuery<Product[], Error>({
    queryKey: ['adminProducts'],
    queryFn: fetchProducts,
    enabled: isAdmin,
    refetchOnWindowFocus: false,
  })

  const { data: weeklyAvgs, isLoading: weeklyAvgsLoading } = useQuery<WeeklyAvg[], Error>({
    queryKey: ['adminWeeklyAvgs'],
    queryFn: fetchWeeklyAverages,
    enabled: isAdmin,
    refetchOnWindowFocus: false,
  })

  // 5. MUTATION FOR UPLOADING A NEW RATE
  const uploadRateMutation = useMutation({
    mutationFn: (newRate: { product_id: number; price: number; region_id: number }) => {
      return fetch('/api/admin/rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRate),
      }).then(res => {
        if (!res.ok) throw new Error('Upload failed')
        return res.json()
      })
    },
    onSuccess: () => {
      // When upload succeeds, refresh the stats
      queryClient.invalidateQueries({ queryKey: ['adminStats'] })
      alert('Rate uploaded successfully!')
      // Clear form
      setPrice('')
      setProductId(products ? String(products[0].id) : '')
    },
    onError: (error: any) => {
      alert(`Error: ${error.message}`)
    }
  })

  const handleSubmitRate = (e: React.FormEvent) => {
    e.preventDefault()
    uploadRateMutation.mutate({
      product_id: Number(productId),
      price: Number(price),
      region_id: Number(regionId)
    })
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/admin/login')
  }

  // 🚀 HANDLER FOR ADD NEW BUTTON
  const handleAddClick = () => {
    setSelectedProduct(null) // Set product to null for Create mode
    setIsModalOpen(true)
  }

  // 🚀 HANDLER FOR EDIT BUTTON
  const handleEditClick = (product: Product) => {
    setSelectedProduct(product) // Set product to the item for Edit mode
    setIsModalOpen(true)
  }

  // 6. RENDER STATES
  if (authLoading || profileLoading) {
    return <Spinner />
  }

  if (!user) {
    router.push('/admin/login')
    return null
  }

  if (profile?.role !== 'admin') {
    router.push('/dashboard') // Redirect farmers
    return null
  }

  // We are an admin. Wait for main data to load.
  if (statsLoading || productsLoading || weeklyAvgsLoading) {
    return <Spinner />
  }

  // 7. JSX RENDER (Converted from admin-dashboard.html)
  return (
    <>
      {/* 🚀 MODAL INTEGRATION */}
      <ProductModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        product={selectedProduct} 
      />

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
            <h2 className="text-base font-bold leading-tight text-primary-darker dark:text-white">Admin User</h2>
            <p className="text-xs text-primary dark:text-secondary">Administrator</p>
          </div>
        </div>
        <nav className="flex-1 space-y-2 p-4">
          <Link
            className="flex items-center gap-3 rounded-lg bg-secondary/30 px-4 py-2 text-sm font-bold text-primary-darker dark:bg-primary/50 dark:text-white"
            href="/admin/dashboard"
          >
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </Link>
        </nav>
        <div className="mt-auto border-t border-secondary/50 p-4 dark:border-primary/30">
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
        <div className="layout-container flex h-full grow flex-col">
          <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-secondary/50 px-6 py-3 dark:border-primary/30 md:px-10">
            <div className="flex items-center gap-4 text-primary-darker dark:text-white">
              <button className="flex h-10 w-10 max-w-[480px] cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-transparent text-sm font-bold leading-normal tracking-[0.015em] text-primary-darker hover:bg-secondary/20 dark:text-background-light dark:hover:bg-primary/50 lg:hidden">
                <span className="material-symbols-outlined text-2xl">menu</span>
              </button>
              <div className="hidden items-center gap-4 lg:flex">
                <h2 className="text-lg font-bold leading-tight tracking-[-0.015em] text-primary-darker dark:text-white">
                  Admin Control Panel
                </h2>
              </div>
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
                Admin Dashboard
              </p>
              <p className="text-base font-normal leading-normal text-primary dark:text-secondary">
                Welcome back, Admin. Manage the platform from here.
              </p>
            </div>
          </div>
          <main className="grid grid-cols-1 gap-6 p-4 px-6 md:px-10 lg:grid-cols-3">
            <div className="flex flex-col gap-6 lg:col-span-3">
              {/* === STATS CARDS === */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {/* Total Items */}
                <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 dark:border-primary/30 dark:bg-primary-darker/50">
                  <div className="flex items-center justify-between">
                    <p className="text-base font-bold leading-normal text-primary-darker dark:text-white">Total Items</p>
                    <span className="material-symbols-outlined text-primary dark:text-secondary">inventory_2</span>
                  </div>
                  <p className="text-4xl font-bold text-primary-darker dark:text-white">{stats?.totalItems ?? 0}</p>
                  <p className="text-sm text-primary dark:text-secondary">Total products in system</p>
                </div>
                {/* Avg. Tomato Price */}
                <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 dark:border-primary/30 dark:bg-primary-darker/50">
                  <div className="flex items-center justify-between">
                    <p className="text-base font-bold leading-normal text-primary-darker dark:text-white">
                      Avg. Tomato Price
                    </p>
                    <span className="material-symbols-outlined text-primary dark:text-secondary">monitoring</span>
                  </div>
                  <p className="text-4xl font-bold text-primary-darker dark:text-white">
                    ${stats?.avgTomatoPrice?.toFixed(2) ?? '0.00'} / kg
                  </p>
                  <p className="text-sm text-primary dark:text-secondary">Latest average price</p>
                </div>
                {/* Total Farmers */}
                <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 dark:border-primary/30 dark:bg-primary-darker/50">
                  <div className="flex items-center justify-between">
                    <p className="text-base font-bold leading-normal text-primary-darker dark:text-white">
                      Total Farmers
                    </p>
                    <span className="material-symbols-outlined text-primary dark:text-secondary">groups</span>
                  </div>
                  <p className="text-4xl font-bold text-primary-darker dark:text-white">{stats?.totalFarmers ?? 0}</p>
                  <p className="text-sm text-primary dark:text-secondary">Total registered farmers</p>
                </div>
              </div>

              {/* === UPLOAD FORM === */}
              <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 dark:border-primary/30 dark:bg-primary-darker/50">
                <h3 className="text-lg font-bold text-primary-darker dark:text-white">Upload Daily Market Rates</h3>
                <form className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5" onSubmit={handleSubmitRate}>
                  <div className="lg:col-span-2">
                    <label className="mb-1 block text-sm font-medium text-primary dark:text-secondary" htmlFor="item-select">
                      Select Item
                    </label>
                    <select
                      id="item-select"
                      className="form-select mt-1 w-full rounded-lg border border-secondary/50 bg-background-light p-3 text-primary-darker focus:border-primary focus:ring-primary/50 dark:border-primary/30 dark:bg-background-dark/30 dark:text-background-light"
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        Select an item
                      </option>
                      {products?.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-primary dark:text-secondary" htmlFor="region-select">
                      Region
                    </label>
                    <select
                      id="region-select"
                      className="form-select mt-1 w-full rounded-lg border border-secondary/50 bg-background-light p-3 text-primary-darker focus:border-primary focus:ring-primary/50 dark:border-primary/30 dark:bg-background-dark/30 dark:text-background-light"
                      value={regionId}
                      onChange={(e) => setRegionId(e.target.value)}
                      required
                    >
                      <option value="1">Punjab</option>
                      <option value="2">Sindh</option>
                      <option value="3">KPK</option>
                      <option value="4">Balochistan</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-primary dark:text-secondary" htmlFor="price-input">
                      Price
                    </label>
                    <input
                      id="price-input"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 1.25"
                      className="form-input mt-1 w-full rounded-lg border border-secondary/50 bg-background-light p-3 text-primary-darker focus:border-primary focus:ring-primary/50 dark:border-primary/30 dark:bg-background-dark/30 dark:text-background-light"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      required
                    />
                  </div>
                  <div className="self-end">
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-primary px-6 py-3 font-bold text-white transition-colors hover:bg-primary-darker"
                      disabled={uploadRateMutation.isPending}
                    >
                      {uploadRateMutation.isPending ? 'Uploading...' : 'Submit Rate'}
                    </button>
                  </div>
                </form>
              </div>

              {/* === MANAGE ITEMS TABLE === */}
              <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 dark:border-primary/30 dark:bg-primary-darker/50">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-primary-darker dark:text-white">Manage Items</h3>
                  {/* 🚀 NEW BUTTON */}
                  <button 
                    onClick={handleAddClick}
                    className="flex items-center gap-2 px-4 py-2 border border-primary dark:border-secondary text-primary dark:text-secondary rounded-lg font-medium text-sm hover:bg-primary/10 dark:hover:bg-secondary/10 transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">add</span>
                    <span>Add New Item</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-secondary/50 text-sm text-primary dark:border-primary/30 dark:text-secondary">
                        <th className="px-4 py-3 font-medium">Item Name</th>
                        <th className="px-4 py-3 font-medium">Category</th>
                        <th className="px-4 py-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products?.map((p) => (
                        <tr key={p.id} className="border-b border-secondary/50 dark:border-primary/30">
                          <td className="px-4 py-3 text-primary-darker dark:text-white">{p.name}</td>
                          <td className="px-4 py-3 capitalize text-primary-darker dark:text-white">{p.category}</td>
                          <td className="px-4 py-3">
                            <button 
                              onClick={() => handleEditClick(p)}
                              className="text-primary hover:underline dark:text-secondary"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* === WEEKLY AVG TABLE === */}
              <div className="flex flex-col gap-4 rounded-xl border border-secondary/50 bg-white p-6 dark:border-primary/30 dark:bg-primary-darker/50">
                <h3 className="text-lg font-bold text-primary-darker dark:text-white">
                  Weekly Average Prices for Vegetables
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-secondary/50 text-sm text-primary dark:border-primary/30 dark:text-secondary">
                        <th className="px-4 py-3 font-medium">Vegetable</th>
                        <th className="px-4 py-3 font-medium">Avg Price (Last 7 Days)</th>
                        <th className="px-4 py-3 text-right font-medium">Trend</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weeklyAvgs?.map((item) => (
                        <tr key={item.name} className="border-b border-secondary/50 dark:border-primary/30">
                          <td className="px-4 py-3 text-primary-darker dark:text-white">{item.name}</td>
                          <td className="px-4 py-3 text-primary-darker dark:text-white">
                            ${item.avg_price.toFixed(2)} / kg
                          </td>
                          <td
                            className={`flex items-center justify-end gap-1 px-4 py-3 ${
                              item.trend_pct > 0
                                ? 'text-green-600 dark:text-green-400'
                                : item.trend_pct < 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-gray-500 dark:text-gray-400'
                            }`}
                          >
                            <span className="material-symbols-outlined text-base">
                              {item.trend_pct > 0 ? 'trending_up' : item.trend_pct < 0 ? 'trending_down' : 'trending_flat'}
                            </span>
                            <span className="text-sm">{item.trend_pct > 0 ? '+' : ''}{item.trend_pct.toFixed(1)}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
    </>
  )
}

export default AdminDashboard
