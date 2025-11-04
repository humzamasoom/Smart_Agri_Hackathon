import { useState } from 'react'
import { NextPage } from 'next'
import { useRouter } from 'next/router'
import { useAuth } from '../context/AuthContext'
import { useProfile } from '../hooks/useProfile'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Spinner } from '../components/Spinner'
import { supabase } from '../lib/supabaseClient'
import NewPostModal from '../components/forum/NewPostModal'
import ViewPostModal from '../components/forum/ViewPostModal'

// 1. DEFINE CORE DATA TYPES
export interface Post {
  id: number
  title: string
  content: string // The full post body
  created_at: string
  author_id: string
  profiles: { full_name: string }
  comments: { count: number }[] // Aggregate count from RLS
}

export interface PostWithComments extends Post {
  forum_comments: any[] // We will rely on ViewPostModal to map this structure
}

// 2. DATA FETCHING
const fetchPosts = async (): Promise<Post[]> => {
  const response = await fetch('/api/forum/posts')
  if (!response.ok) throw new Error('Failed to fetch posts.')
  return response.json()
}

// 3. THE PAGE COMPONENT
const CommunityForumPage: NextPage = () => {
  const { user, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading } = useProfile()
  const router = useRouter()

  // Modal state
  const [isNewPostModalOpen, setIsNewPostModalOpen] = useState(false)
  const [isViewPostModalOpen, setIsViewPostModalOpen] = useState(false)
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // 4. QUERY FOR POSTS
  const { data: posts, isLoading: postsLoading } = useQuery<Post[], Error>({
    queryKey: ['forumPosts'],
    queryFn: fetchPosts,
    enabled: !!user,
    refetchOnWindowFocus: false,
  })

  // 5. AUTH AND REDIRECT
  if (authLoading || profileLoading) return <Spinner />
  if (!user) {
    router.push('/')
    return null
  }
  if (profile?.role === 'admin') {
    router.push('/admin/dashboard')
    return null
  }

  // Filter posts based on search query
  const filteredPosts =
    posts?.filter(
      (post) =>
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.content.toLowerCase().includes(searchQuery.toLowerCase())
    ) || []

  const handleViewPost = (id: number) => {
    setSelectedPostId(id)
    setIsViewPostModalOpen(true)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  // 6. JSX RENDER (Converted from community-forum.html)
  return (
    <>
      {/* Modals */}
      <NewPostModal isOpen={isNewPostModalOpen} onClose={() => setIsNewPostModalOpen(false)} />
      <ViewPostModal isOpen={isViewPostModalOpen} onClose={() => setIsViewPostModalOpen(false)} postId={selectedPostId} />

      {/* Main Page Layout */}
      <div className="relative flex min-h-screen w-full bg-[#eef3f0] dark:bg-background-dark font-display text-text-primary dark:text-white">
        {/* Sidebar */}
        <aside className="flex flex-col w-64 p-4 bg-[#F6F8F6] dark:bg-[#152210] border-r border-gray-200 dark:border-gray-800">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div
                className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10"
                style={{
                  backgroundImage:
                    'url("https://lh3.googleusercontent.com/aida-public/AB6AXuAIAdDNAtzixjvLV-jDEBcg72CezqvS2ZwAYX4w-a_S8eFQEYpV1cJxj-tkhHdRCgeaTzNZZTPimZ-0i2mSJoIf4bf7Wvj5xzJXeHqo42yqV_DSI5iWrbxODal--aY4N7UPQS-JmFb9Zr8CfurQM7Hs269tv7qjQ0qaXlOBWdlY8lh-ZMslkpAExnkmglgnAmd2XC68B-YRCJzCg6lDxfriH9-vS-OHK0e9ov-yUrd4GsrpcalkzOHRRd3XwXGpDeG-D-JvT-9SLexp")',
                }}
              ></div>
              <div className="flex flex-col">
                <h1 className="text-[#043915] dark:text-white text-base font-bold">{profile?.full_name || user?.email}</h1>
                <p className="text-primary dark:text-[#B0CE88] text-sm font-normal">SmartAgri</p>
              </div>
            </div>
            <nav className="flex flex-col gap-2 mt-6">
              <Link
                className="flex items-center gap-3 px-3 py-2 text-[#043915] dark:text-gray-300 rounded-lg hover:bg-primary/20 dark:hover:bg-primary/30"
                href="/dashboard"
              >
                <span className="material-symbols-outlined text-xl">grid_view</span>
                <p className="text-sm font-medium">Dashboard</p>
              </Link>
              <Link
                className="flex items-center gap-3 px-3 py-2 text-[#043915] dark:text-gray-300 rounded-lg hover:bg-primary/20 dark:hover:bg-primary/30"
                href="/market-rates"
              >
                <span className="material-symbols-outlined text-xl">trending_up</span>
                <p className="text-sm font-medium">Market Rates</p>
              </Link>
              <Link
                className="flex items-center gap-3 px-3 py-2 text-[#043915] dark:text-gray-300 rounded-lg hover:bg-primary/20 dark:hover:bg-primary/30"
                href="/analytics"
              >
                <span className="material-symbols-outlined text-xl">bar_chart</span>
                <p className="text-sm font-medium">Analytics</p>
              </Link>
              <Link
                className="flex items-center gap-3 px-3 py-2 rounded-lg bg-primary/20 dark:bg-primary/30 text-primary dark:text-white"
                href="/forum"
              >
                <span className="material-symbols-outlined text-xl font-bold">forum</span>
                <p className="text-sm font-bold">Community Forum</p>
              </Link>
              <Link
                className="flex items-center gap-3 px-3 py-2 text-[#043915] dark:text-gray-300 rounded-lg hover:bg-primary/20 dark:hover:bg-primary/30"
                href="#"
              >
                <span className="material-symbols-outlined text-xl">settings</span>
                <p className="text-sm font-medium">Settings</p>
              </Link>
            </nav>
          </div>
          <div className="mt-auto">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-3 py-2 text-[#043915] dark:text-gray-300 rounded-lg hover:bg-primary/20 dark:hover:bg-primary/30"
            >
              <span className="material-symbols-outlined text-xl">logout</span>
              <p className="text-sm font-medium">Logout</p>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8 bg-[#eef3f0] dark:bg-background-dark">
          <div className="w-full max-w-4xl mx-auto">
            <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h1 className="text-[#043915] dark:text-white text-4xl font-black tracking-tight">Community Forum</h1>
              <button
                onClick={() => setIsNewPostModalOpen(true)}
                className="flex items-center justify-center h-10 px-5 text-sm font-bold text-white rounded-lg bg-primary hover:bg-primary/90 transition-colors"
              >
                <span className="truncate">Create New Post</span>
              </button>
            </header>

            <div className="mb-8">
              <label className="flex flex-col w-full">
                <div className="relative flex items-stretch w-full">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <span className="material-symbols-outlined text-primary/80 dark:text-[#B0CE88]/80">search</span>
                  </div>
                  <input
                    className="w-full h-12 pl-10 pr-4 text-base font-normal bg-white dark:bg-background-dark dark:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg form-input placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-primary focus:border-primary"
                    placeholder="Search topics..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </label>
            </div>

            {/* Post List Container */}
            <div className="flex flex-col gap-6">
              {postsLoading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="p-6 bg-white dark:bg-black/20 rounded-xl animate-pulse">
                    <div className="flex flex-col items-stretch justify-start gap-6 @lg:flex-row @lg:items-start">
                      <div className="w-full @lg:w-1/3 bg-gray-200 dark:bg-gray-700 aspect-video rounded-lg"></div>
                      <div className="flex-1 space-y-3">
                        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
                      </div>
                    </div>
                  </div>
                ))
              ) : filteredPosts.length === 0 ? (
                <div className="p-12 bg-white dark:bg-black/20 rounded-xl text-center">
                  <p className="text-gray-600 dark:text-gray-400">No posts found.</p>
                </div>
              ) : (
                filteredPosts.map((post) => (
                  <div
                    key={post.id}
                    className="post-card p-6 bg-white dark:bg-black/20 rounded-xl @container hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => handleViewPost(post.id)}
                  >
                    <div className="flex flex-col items-stretch justify-start @lg:flex-row @lg:items-start gap-6">
                      {/* Mock Image Placeholder */}
                      <div
                        className="post-image w-full @lg:w-1/3 bg-center bg-no-repeat aspect-video bg-cover rounded-lg"
                        style={{
                          backgroundImage: `url("https://lh3.googleusercontent.com/aida-public/AB6AXuARGqlcTYSx_hCfQRXGwP82mai0ycXj6xNvyCWVnK_MGjkkzM9d-rBgp79FGbNGguD6a1-QQbILfc-QqWlSOQK2ao4RN1FhEWkVg-BidEiJ3YD91qQhPBl_LUYgd2c1tU1Uic6kK5rIen6bbTtCiQkzLqo5qCSvhJZkG9cF7vcjLBlDJjFqk5ypb37S0RerCk2L5W6_a_IlXTVQs3Iy2s34y6OzOI78Mt9RNMBWviwvfCxEX8Y17oUv5ZXcFW0HHM4-A4GXOaxJLzcb")`,
                        }}
                      ></div>
                      <div className="flex flex-col items-stretch justify-center flex-1 gap-2">
                        <h3 className="post-title text-[#043915] dark:text-white text-xl font-bold tracking-tight hover:text-primary dark:hover:text-[#B0CE88]">
                          {post.title}
                        </h3>
                        <div className="flex flex-col gap-1">
                          <p className="post-author text-gray-600 dark:text-gray-400 text-sm">
                            By {post.profiles?.full_name || 'Farmer'} • {new Date(post.created_at).toLocaleDateString()}
                          </p>
                          <p className="post-comments text-gray-600 dark:text-gray-400 text-sm">
                            {post.comments?.[0]?.count || 0} Comments
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  )
}

export default CommunityForumPage

