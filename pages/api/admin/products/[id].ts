import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'
import { productsCache } from '../products'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const supabase = createPagesServerClient({ req, res })
  const productId = req.query.id as string

  try {
    // CHECK FOR ADMIN ROLE (First, for all methods)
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

    // Handle HTTP Methods
    switch (req.method) {
      case 'PUT':
        // Update a product
        const { name, category } = req.body

        if (!name || !category) {
          return res.status(400).json({ error: 'Missing name or category.' })
        }

        const { data: updatedProduct, error: updateError } = await supabase
          .from('products')
          .update({ name, category })
          .eq('id', productId)
          .select('id, name, category')
          .single()

        if (updateError) {
          if (updateError.code === '23505') {
            // Postgres unique constraint error
            return res.status(409).json({ error: 'Product name already exists.' })
          }
          throw updateError
        }

        // Clear cache so next GET fetches fresh data
        productsCache.clear()
        return res.status(200).json(updatedProduct)

      case 'DELETE':
        // Delete a product
        const { error: deleteError } = await supabase
          .from('products')
          .delete()
          .eq('id', productId)

        if (deleteError) {
          throw deleteError
        }

        // Clear cache
        productsCache.clear()
        return res.status(200).json({ message: 'Product deleted successfully.' })

      default:
        res.setHeader('Allow', ['PUT', 'DELETE'])
        return res.status(405).json({ error: `Method ${req.method} Not Allowed` })
    }
  } catch (error: any) {
    console.error(`Product [${productId}] API Error:`, error.message)
    return res.status(500).json({ error: `Server error: ${error.message}` })
  }
}

