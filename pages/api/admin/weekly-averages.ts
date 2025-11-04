import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

// 1. 🚀 ADD CACHE
export const weeklyAvgCache = new Map<string, { data: any; timestamp: number }>()
const CACHE_DURATION_MS = 1000 * 60 * 30 // 30 minutes

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const supabase = createPagesServerClient({ req, res })

  try {
    // Get the category
    const category = (req.query.category as string) || 'vegetable'

    // 2. 🚀 CHECK CACHE
    const cacheKey = `weekly_avg_${category}`
    const cached = weeklyAvgCache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MS) {
      return res.status(200).json(cached.data)
    }

    // 3. CHECK FOR ADMIN ROLE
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

    // 4. CALL DB
    const { data, error } = await supabase.rpc('get_weekly_avg_prices_by_category', {
      category_param: category,
    })

    if (error) {
      console.error('Weekly Avg RPC Error:', error.message)
      return res.status(500).json({ error: error.message })
    }

    // 5. 🚀 SAVE TO CACHE
    weeklyAvgCache.set(cacheKey, { data, timestamp: Date.now() })

    res.status(200).json(data)
  } catch (error: any) {
    res.status(500).json({ error: `Server error: ${error.message}` })
  }
}
