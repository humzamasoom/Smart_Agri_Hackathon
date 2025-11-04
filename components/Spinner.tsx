import React from 'react'

export const Spinner = () => {
  return (
    <div className="flex h-screen items-center justify-center bg-background-light dark:bg-background-dark">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-16 w-16">
          <div className="absolute h-16 w-16 animate-spin rounded-full border-4 border-secondary/30 border-t-primary dark:border-primary/30 dark:border-t-secondary"></div>
        </div>
        <p className="text-sm font-medium text-primary dark:text-secondary">Loading...</p>
      </div>
    </div>
  )
}

