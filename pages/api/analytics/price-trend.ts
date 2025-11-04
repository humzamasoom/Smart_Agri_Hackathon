import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const supabase = createPagesServerClient({ req, res })

  try {
    // 1. Auth and Get Region ID
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { data: profile } = await supabase
      .from('profiles')
      .select('region_id')
      .eq('id', user.id)
      .single()

    if (!profile) return res.status(404).json({ error: 'Profile not found' })

    // 2. Get Product IDs
    // 'products' query param can be '1' or '1,2,3'
    const productIdsParam = req.query.products as string
    if (!productIdsParam) {
      return res.status(400).json({ error: 'Missing product IDs' })
    }
    const productIds = productIdsParam.split(',').map(id => parseInt(id.trim()))

    // 3. Define the date range (Last 7 days)
    const today = new Date()
    const dateSevenDaysAgo = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000))

    // 4. Fetch the data
    const { data, error } = await supabase
      .from('market_prices')
      .select('price, date, products ( name )')
      .eq('region_id', profile.region_id)
      .in('product_id', productIds)
      .gte('date', dateSevenDaysAgo.toISOString().split('T')[0]) // Prices within the last 7 days
      .order('date', { ascending: true })

    if (error) {
      console.error('Analytics DB Error:', error.message)
      return res.status(500).json({ error: error.message })
    }

    // 5. Group and format the data for the chart frontend
    const formattedData = formatChartData(data as any)
    res.status(200).json(formattedData)

  } catch (error: any) {
    res.status(500).json({ error: `Server error: ${error.message}` })
  }
}

// Helper to format data for Chart.js
function formatChartData(data: any[]): { labels: string[], datasets: any[] } {
  const pricesByProduct = new Map<string, { [date: string]: number }>()
  const dates = new Set<string>()

  data.forEach(item => {
    const productName = item.products.name
    const date = new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

    if (!pricesByProduct.has(productName)) {
      pricesByProduct.set(productName, {})
    }
    pricesByProduct.get(productName)![date] = item.price
    dates.add(date)
  })

  // Ensure dates are sorted chronologically
  const sortedDates = Array.from(dates).sort((a, b) => {
    return new Date(a).getTime() - new Date(b).getTime()
  })

  const datasets = Array.from(pricesByProduct.keys()).map((productName, index) => {
    const prices = pricesByProduct.get(productName)!

    // Assign unique colors
    const colors = ['#4C763B', '#B0CE88', '#043915', '#FFFD8F', '#8B4513']
    const color = colors[index % colors.length]

    return {
      label: productName,
      data: sortedDates.map(date => prices[date] || null), // Use null for missing data points
      borderColor: color,
      backgroundColor: color + '40', // Light transparency
      tension: 0.3,
    }
  })

  return { labels: sortedDates, datasets }
}

