import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const supabase = createPagesServerClient({ req, res })

  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { data: profile } = await supabase
      .from('profiles')
      .select('region_id')
      .eq('id', user.id)
      .single()

    if (!profile) return res.status(404).json({ error: 'Profile not found' })

    // 3. Get query parameters (SIMPLIFIED)
    const {
      page = 1,
      perPage = 6, // 6 rows per page
      search = null,
    } = req.query

    // 4. Call our new database function (SIMPLIFIED)
    const { data, error } = await supabase.rpc('get_paged_market_rates', {
      region_id_param: profile.region_id,
      search_term: search as string | null,
      page_num: Number(page),
      page_size: Number(perPage),
    })

    if (error) {
      console.error('RPC Error:', error.message)
      return res.status(500).json({ error: error.message })
    }

    // 5. The function returns a single object { data: [], total_count: 0 }
    res.status(200).json(data)
  } catch (error: any) {
    res.status(500).json({ error: `Server error: ${error.message}` })
  }
}
