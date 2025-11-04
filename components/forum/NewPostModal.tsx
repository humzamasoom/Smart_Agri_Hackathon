import React, { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Post } from '../../pages/forum' // Import Post type from the main page

interface NewPostModalProps {
  isOpen: boolean
  onClose: () => void
}

const NewPostModal: React.FC<NewPostModalProps> = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('') // Simple text input for mock image URL

  // Mutation for creating a new post
  const createPostMutation = useMutation({
    mutationFn: (newPost: { title: string; content: string }) => {
      return fetch('/api/forum/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPost),
      }).then(res => {
        if (!res.ok) throw new Error('Failed to create post')
        return res.json()
      })
    },
    onSuccess: (newPost: Post) => {
      queryClient.invalidateQueries({ queryKey: ['forumPosts'] }) // Refresh main list
      alert(`Post "${newPost.title}" created successfully!`)
      setTitle('')
      setContent('')
      setImageUrl('')
      onClose()
    },
    onError: (error: any) => {
      alert(`Error creating post: ${error.message}`)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createPostMutation.mutate({ title, content })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl dark:bg-zinc-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-6 flex-shrink-0">
          <h1 className="text-2xl font-bold text-smartagri-text dark:text-white">Create New Post</h1>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            disabled={createPostMutation.isPending}
          >
            <span className="material-symbols-outlined text-gray-600 dark:text-gray-300">close</span>
          </button>
        </div>

        {/* Form Content */}
        <form id="new-post-form" className="flex flex-col gap-6 p-6 overflow-y-auto" onSubmit={handleSubmit}>
          <label className="flex flex-col">
            <p className="pb-2 text-base font-medium leading-normal text-smartagri-text dark:text-gray-300">Title</p>
            <input 
              className="form-input h-14 w-full rounded-lg border border-smartagri-secondary/50 bg-background-light p-[15px] text-base text-smartagri-text placeholder:text-gray-400 focus:border-primary focus:ring-primary/20 dark:bg-background-dark-modal/50 dark:text-white" 
              placeholder="Enter your post title..." 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              required 
              disabled={createPostMutation.isPending}
            />
          </label>
          <label className="flex flex-col">
            <p className="pb-2 text-base font-medium leading-normal text-smartagri-text dark:text-gray-300">Description</p>
            <textarea 
              className="form-input min-h-48 w-full rounded-lg border border-smartagri-secondary/50 bg-background-light p-[15px] text-base text-smartagri-text placeholder:text-gray-400 focus:border-primary focus:ring-primary/20 dark:bg-background-dark-modal/50 dark:text-white" 
              placeholder="What would you like to share?" 
              value={content} 
              onChange={(e) => setContent(e.target.value)} 
              required
              disabled={createPostMutation.isPending}
            ></textarea>
          </label>
          {/* Image Upload Placeholder */}
          <div className="flex flex-col gap-4">
            <p className="text-base font-medium leading-normal text-smartagri-text dark:text-gray-300">Mock Image URL</p>
            <input 
              className="form-input h-12 w-full rounded-lg border border-smartagri-secondary/50 bg-background-light p-[15px] text-base text-smartagri-text placeholder:text-gray-400 focus:border-primary focus:ring-primary/20 dark:bg-background-dark-modal/50 dark:text-white" 
              placeholder="Paste an image URL (optional)" 
              value={imageUrl} 
              onChange={(e) => setImageUrl(e.target.value)} 
              disabled={createPostMutation.isPending}
            />
          </div>
        </form>
        
        {/* Modal Footer / Action Buttons */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 p-6 flex-shrink-0">
          <button type="button" onClick={onClose} className="flex h-12 px-5 bg-gray-100 text-gray-700 rounded-lg text-base font-bold hover:bg-gray-200 transition-colors disabled:opacity-50" disabled={createPostMutation.isPending}>
            <span>Cancel</span>
          </button>
          <button type="submit" form="new-post-form" className="flex h-12 px-5 bg-smartagri-primary text-white rounded-lg text-base font-bold hover:bg-smartagri-primary/90 transition-colors disabled:opacity-50" disabled={createPostMutation.isPending}>
            <span>{createPostMutation.isPending ? 'Uploading...' : 'Upload Post'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default NewPostModal

