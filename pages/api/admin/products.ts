import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

// 1. 🚀 ADD CACHE
export const productsCache = new Map<string, { data: any; timestamp: number }>()
const CACHE_DURATION_MS = 1000 * 60 * 30 // 30 minutes

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const supabase = createPagesServerClient({ req, res })

  try {
    // 2. CHECK FOR ADMIN ROLE (First, for all methods)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Admins only.' })
    }

    // 3. Handle HTTP Methods
    switch (req.method) {
      case 'GET':
        // 🚀 CHECK CACHE
        const cacheKey = 'all_products'
        const cached = productsCache.get(cacheKey)
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MS) {
          return res.status(200).json(cached.data)
        }

        // FETCH FROM DB
        const { data, error } = await supabase
          .from('products')
          .select('id, name, category')
          .order('name', { ascending: true })

        if (error) {
          console.error('Admin Products Error:', error.message)
          return res.status(500).json({ error: error.message })
        }

        // 🚀 SAVE TO CACHE
        productsCache.set(cacheKey, { data, timestamp: Date.now() })
        return res.status(200).json(data)

      case 'POST':
        // 👈 NEW LOGIC - Create a new product
        const { name, category } = req.body

        if (!name || !category) {
          return res.status(400).json({ error: 'Missing name or category.' })
        }

        const { data: newProduct, error: postError } = await supabase
          .from('products')
          .insert({ name, category })
          .select('id, name, category')
          .single()

        if (postError) {
          if (postError.code === '23505') {
            // Postgres unique constraint error
            return res.status(409).json({ error: 'Product name already exists.' })
          }
          throw postError
        }

        // Clear cache so next GET fetches fresh data
        productsCache.clear()
        return res.status(201).json(newProduct)

      default:
        res.setHeader('Allow', ['GET', 'POST'])
        return res.status(405).json({ error: `Method ${req.method} Not Allowed` })
    }
  } catch (error: any) {
    res.status(500).json({ error: `Server error: ${error.message}` })
  }
}
