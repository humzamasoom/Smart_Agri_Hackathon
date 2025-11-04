import React, { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { PostWithComments } from '../../pages/forum' // Import PostWithComments type

// Define comment structure
interface Comment {
  id: number
  content: string
  created_at: string
  author_id: string
  profiles: { full_name: string }
}

interface ViewPostModalProps {
  isOpen: boolean
  onClose: () => void
  postId: number | null
}

const ViewPostModal: React.FC<ViewPostModalProps> = ({ isOpen, onClose, postId }) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [postData, setPostData] = useState<PostWithComments | null>(null)
  const [loading, setLoading] = useState(false)
  const [commentText, setCommentText] = useState('')

  // 1. Fetch post and comments when modal opens
  useEffect(() => {
    if (isOpen && postId) {
      setLoading(true)
      fetch(`/api/forum/posts/${postId}`)
        .then(res => res.json())
        .then(data => {
          setPostData(data)
          setLoading(false)
        })
        .catch(error => {
          console.error("Failed to fetch post:", error)
          setLoading(false)
        })
    } else {
      setPostData(null) // Clear data when closed
    }
  }, [isOpen, postId])

  // 2. Mutation for adding a new comment
  const commentMutation = useMutation({
    mutationFn: (commentContent: string) => {
      return fetch(`/api/forum/posts/${postId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentContent }),
      }).then(res => {
        if (!res.ok) throw new Error('Failed to post comment')
        return res.json()
      })
    },
    onSuccess: (newComment) => {
      // Optimistically update the UI if successful
      setPostData(prev => {
        if (!prev) return null
        // Create a mock profile object for the new comment
        const newCommentWithProfile = {
          ...newComment,
          profiles: { full_name: user?.user_metadata.full_name || user?.email?.split('@')[0] || 'You' },
          created_at: new Date().toISOString()
        }
        return {
          ...prev,
          forum_comments: [...prev.forum_comments, newCommentWithProfile],
        }
      })
      // Clear comment box and re-fetch main post list count in background
      setCommentText('')
      queryClient.invalidateQueries({ queryKey: ['forumPosts'] })
    },
    onError: (error: any) => {
      alert(`Error posting comment: ${error.message}`)
    },
  })

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (commentText.trim()) {
      commentMutation.mutate(commentText)
    }
  }

  if (!isOpen) return null

  // Render loading or error state inside modal
  let content
  if (loading || !postData) {
    content = <div className="flex items-center justify-center py-12">Loading post...</div>
  } else {
    // Map comments to the Comment interface
    const comments: Comment[] = postData.forum_comments.map((c: any) => ({
      id: c.id,
      content: c.content,
      created_at: c.created_at,
      author_id: c.author_id,
      profiles: c.profiles,
    })).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) // Sort by date

    content = (
      <div className="flex flex-col gap-4">
        {/* HeaderImage - Mocked */}
        <div id="modal-post-image" className="w-full bg-center bg-no-repeat bg-cover flex flex-col justify-end overflow-hidden rounded-lg min-h-64 sm:min-h-80" data-alt="Post image" style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuARGqlcTYSx_hCfQRXGwP82mai0ycXj6xNvyCWVnK_MGjkkzM9d-rBgp79FGbNGguD6a1-QQbILfc-QqWlSOQK2ao4RN1FhEWkVg-BidEiJ3YD91qQhPBl_LUYgd2c1tU1Uic6kK5rIen6bbTtCiQkzLqo5qCSvhJZkG9cF7vcjLBlDJjFqk5ypb37S0RerCk2L5W6_a_IlXTVQs3Iy2s34y6OzOI78Mt9RNMBWviwvfCxEX8Y17oUv5ZXcFW0HHM4-A4GXOaxJLzcb")' }}></div>
        {/* MetaText */}
        <p className="text-text-primary/80 dark:text-white/60 text-sm font-normal">
            By {postData.profiles?.full_name || 'Farmer'} • {new Date(postData.created_at).toLocaleDateString()}
        </p>
        {/* BodyText */}
        <p className="text-text-primary dark:text-white/90 text-base font-normal leading-relaxed">{postData.content}</p>
        {/* Engagement Bar - Mocked */}
        <div className="flex items-center gap-6 border-y border-gray-200 dark:border-zinc-700 py-3">
            <button className="flex items-center gap-2 text-primary dark:text-secondary font-medium hover:opacity-80 transition-opacity">
                <span className="material-symbols-outlined text-xl">thumb_up</span>
                <span>{comments.length * 2 + 1} Likes</span>
            </button>
            <span className="text-sm text-text-primary/80 dark:text-white/80">{comments.length} Comments</span>
        </div>
        {/* Comments Section */}
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-bold text-text-primary dark:text-white">Comments ({comments.length})</h2>
          <div className="flex flex-col gap-4">
            {comments.map((c) => (
              <div key={c.id} className="flex flex-col gap-2 rounded-lg bg-gray-50 dark:bg-zinc-800 p-4">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-text-primary dark:text-white">{c.profiles?.full_name || 'Farmer'}</p>
                  <p className="text-xs text-text-primary/60 dark:text-white/50">{new Date(c.created_at).toLocaleDateString()}</p>
                </div>
                <p className="text-sm text-text-primary/90 dark:text-white/80">{c.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-2xl dark:bg-zinc-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-zinc-700 p-4 sm:p-6 flex-shrink-0">
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary dark:text-white">{postData?.title || 'Post'}</h1>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <span className="material-symbols-outlined text-gray-600 dark:text-gray-300">close</span>
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">{content}</div>
        
        {/* Add Comment Form */}
        <div className="flex-shrink-0 border-t border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/80 backdrop-blur-sm p-4 sm:p-6">
          <form className="flex flex-col sm:flex-row items-start gap-4" onSubmit={handleCommentSubmit}>
            <textarea 
              className="flex-1 w-full rounded-lg border-gray-300 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white focus:ring-primary focus:border-primary transition" 
              placeholder="Write a comment..." 
              rows={2} 
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              disabled={commentMutation.isPending}
            ></textarea>
            <button 
              className="w-full sm:w-auto self-stretch sm:self-end justify-center rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary/80 transition-colors disabled:opacity-50" 
              type="submit"
              disabled={!commentText.trim() || commentMutation.isPending}
            >
              {commentMutation.isPending ? 'Posting...' : 'Submit Comment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ViewPostModal

