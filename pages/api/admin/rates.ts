import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

// 1. 🚀 IMPORT THE CACHES FROM OUR OTHER API FILES
// This is a simple way to share the cache in a serverless environment
// A more complex app would use Redis or another shared cache
import { weatherCache } from '../dashboard' // We might affect farmer stats
import { statsCache } from './stats'
import { weeklyAvgCache } from './weekly-averages'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // We only allow POST requests
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  const supabase = createPagesServerClient({ req, res })

  try {
    // 1. Get the logged-in user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    // 2. CHECK FOR ADMIN ROLE
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Admins only.' })
    }

    // 3. Get the data from the form
    const { product_id, price, region_id } = req.body

    if (!product_id || !price || !region_id) {
      return res.status(400).json({ error: 'Missing required fields: product_id, price, and region_id are required.' })
    }

    // 4. Upsert the price into the database
    const { error } = await supabase.from('market_prices').upsert({
      product_id: product_id,
      price: price,
      region_id: region_id,
      date: new Date().toISOString().split('T')[0],
      uploaded_by_admin_id: user.id
    }, {
      onConflict: 'product_id, region_id, date'
    })

    if (error) {
      console.error('Price Upsert Error:', error.message)
      return res.status(500).json({ error: error.message })
    }

    // 5. 🚀 CLEAR RELEVANT CACHES
    statsCache.clear()
    weeklyAvgCache.clear()
    weatherCache.clear() // Farmer's dashboard might use this

    // 6. Return success
    res.status(200).json({ success: true, message: 'Rate uploaded successfully.' })
  } catch (error: any) {
    res.status(500).json({ error: `Server error: ${error.message}` })
  }
}
