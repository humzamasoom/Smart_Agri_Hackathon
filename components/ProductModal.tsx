import React, { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

interface Product {
  id: number
  name: string
  category: string
}

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  product: Product | null // Null means "Create" mode
}

const ProductModal: React.FC<ModalProps> = ({ isOpen, onClose, product }) => {
  const queryClient = useQueryClient()
  const isEditMode = !!product // Check if we are editing an existing product

  const [name, setName] = useState('')
  const [category, setCategory] = useState('vegetable') // Default to vegetable
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (isEditMode && product) {
      setName(product.name)
      setCategory(product.category)
    } else {
      // Reset for Create mode
      setName('')
      setCategory('vegetable')
    }
    setMessage('')
  }, [product, isEditMode])

  // 🚀 1. MUTATION: CREATE new product
  const createMutation = useMutation({
    mutationFn: (data: { name: string; category: string }) => {
      return fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then(res => {
        if (!res.ok) throw new Error('Failed to create item.')
        return res.json()
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminProducts'] })
      alert('New item created successfully!')
      onClose()
    },
    onError: (error: any) => {
      setMessage(error.message)
    }
  })

  // 🚀 2. MUTATION: UPDATE existing product
  const updateMutation = useMutation({
    mutationFn: (data: { name: string; category: string }) => {
      return fetch(`/api/admin/products/${product!.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then(res => {
        if (!res.ok) throw new Error('Failed to update item.')
        return res.json()
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminProducts'] })
      alert('Item updated successfully!')
      onClose()
    },
    onError: (error: any) => {
      setMessage(error.message)
    }
  })

  // 🚀 3. MUTATION: DELETE product
  const deleteMutation = useMutation({
    mutationFn: () => {
      return fetch(`/api/admin/products/${product!.id}`, {
        method: 'DELETE'
      }).then(res => {
        if (!res.ok) throw new Error('Failed to delete item.')
        return res.json()
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminProducts'] })
      alert('Item deleted successfully.')
      onClose()
    },
    onError: (error: any) => {
      alert(`Delete Failed: ${error.message}`)
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isEditMode) {
      updateMutation.mutate({ name, category })
    } else {
      createMutation.mutate({ name, category })
    }
  }

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete "${product!.name}"? This is irreversible.`)) {
      deleteMutation.mutate()
    }
  }

  if (!isOpen) return null

  const theme = {
    primary: 'bg-primary hover:bg-primary-darker',
    danger: 'bg-red-600 hover:bg-red-700',
    text: 'text-primary-darker dark:text-white',
    border: 'border-secondary/50 dark:border-primary/30',
  }

  const isBusy = updateMutation.isPending || deleteMutation.isPending || createMutation.isPending

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="relative flex w-full max-w-md flex-col rounded-xl bg-white shadow-2xl dark:bg-zinc-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-zinc-700 p-6">
          <h2 className={`text-xl font-bold ${theme.text}`}>
            {isEditMode ? 'Edit Item' : 'Add New Item'}
          </h2>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            disabled={isBusy}
          >
            <span className="material-symbols-outlined text-gray-600 dark:text-gray-300">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <form className="flex flex-col gap-4 p-6" onSubmit={handleSubmit}>
          {/* Name Field */}
          <label className="flex flex-col gap-2">
            <span className={`text-sm font-medium ${theme.text}`}>Item Name</span>
            <input
              type="text"
              className={`form-input h-12 w-full rounded-lg border ${theme.border} bg-white dark:bg-zinc-800 px-4 text-base ${theme.text} placeholder:text-gray-400 focus:border-primary focus:ring-primary/50 focus:ring-2`}
              placeholder="e.g., Tomato"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={isBusy}
            />
          </label>

          {/* Category Field */}
          <label className="flex flex-col gap-2">
            <span className={`text-sm font-medium ${theme.text}`}>Category</span>
            <select
              className={`form-select h-12 w-full rounded-lg border ${theme.border} bg-white dark:bg-zinc-800 px-4 text-base ${theme.text} focus:border-primary focus:ring-primary/50 focus:ring-2`}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              disabled={isBusy}
            >
              <option value="vegetable">Vegetable</option>
              <option value="fruit">Fruit</option>
              <option value="grain">Grain</option>
              <option value="livestock">Livestock</option>
            </select>
          </label>

          {message && <p className="text-red-500 text-sm font-medium mt-2">{message}</p>}

          {/* Action Buttons */}
          <div className="flex justify-between pt-4 gap-3">
            {isEditMode ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isBusy}
                className={`px-4 py-2 text-sm font-bold text-white rounded-lg ${theme.danger} transition-colors disabled:opacity-50`}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Item'}
              </button>
            ) : (
              // Empty placeholder for alignment in Create mode
              <span></span>
            )}
            
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isBusy}
                className="px-4 py-2 text-sm font-bold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className={`px-4 py-2 text-sm font-bold text-white rounded-lg ${theme.primary} transition-colors disabled:opacity-50`}
              >
                {isEditMode 
                  ? (updateMutation.isPending ? 'Saving...' : 'Save Changes') 
                  : (createMutation.isPending ? 'Creating...' : 'Create Item')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ProductModal

