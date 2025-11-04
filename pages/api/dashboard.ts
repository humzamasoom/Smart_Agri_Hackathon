import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

// --- TYPE DEFINITIONS ---
type PriceEntry = {
  price: number
  products: {
    id: number
    name: string
  }
}

type WeatherData = {
  temp: number | string
  condition: string
  humidity: number | string
}

// 1. 🚀 SERVER-SIDE CACHE
export const weatherCache = new Map<
  string,
  { data: WeatherData; timestamp: number }
>()
const CACHE_DURATION_MS = 1000 * 60 * 30 // 30 minutes

/**
 * UPDATED: Function to fetch live weather data (with caching)
 */
async function getWeatherData(regionName: string): Promise<WeatherData> {
  const apiKey = process.env.OPENWEATHER_API_KEY
  const cacheKey = regionName

  // 1. Check cache
  const cached = weatherCache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MS) {
    return cached.data // Return fresh data from cache
  }

  // 2. If cache is stale or empty, fetch new data
  if (!apiKey) return { temp: 'N/A', condition: 'Config Error', humidity: 'N/A' }

  const url = `https://api.openweathermap.org/data/2.5/weather?q=${regionName},PK&appid=${apiKey}&units=metric`

  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Weather API error: ${response.statusText}`)

    const data = await response.json()
    const formattedData: WeatherData = {
      temp: Math.round(data.main.temp),
      condition: data.weather[0]?.description || 'Clear',
      humidity: data.main.humidity,
    }

    // 3. Save to cache
    weatherCache.set(cacheKey, { data: formattedData, timestamp: Date.now() })
    return formattedData
  } catch (error: any) {
    console.error('Failed to fetch weather:', error.message)
    return { temp: 'N/A', condition: 'Error', humidity: 'N/A' }
  }
}

// --- MAIN API HANDLER ---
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
      .select('region_id, full_name, regions ( name )')
      .eq('id', user.id)
      .single()

    if (!profile || !profile.region_id || !(profile as any).regions) {
      return res.status(404).json({ error: 'Profile or region name not found.' })
    }

    const userRegionId = profile.region_id
    const userRegionName = (profile as any).regions.name

    const [
      todayPricesPromise,
      yesterdayPricesPromise,
      recentPostsPromise,
      weatherPromise,
    ] = [
      supabase
        .from('market_prices')
        .select('price, products ( id, name )')
        .eq('region_id', userRegionId)
        .eq('date', new Date().toISOString().split('T')[0]),

      supabase
        .from('market_prices')
        .select('price, products ( id )')
        .eq('region_id', userRegionId)
        .eq('date', new Date(Date.now() - 86400000).toISOString().split('T')[0]),

      supabase
        .from('forum_posts')
        .select('title, profiles ( full_name )')
        .order('created_at', { ascending: false })
        .limit(3),

      getWeatherData(userRegionName),
    ]

    const [
      { data: todayPrices, error: todayError },
      { data: yesterdayPrices, error: yestError },
      { data: recentPostsData, error: postsError },
      weatherData,
    ] = await Promise.all([
      todayPricesPromise,
      yesterdayPricesPromise,
      recentPostsPromise,
      weatherPromise,
    ])

    if (todayError || yestError || postsError) {
      console.error('DB Error:', todayError || yestError || postsError)
      return res.status(500).json({ error: 'Failed to fetch dashboard data.' })
    }

    const priceChanges = calculatePriceChanges(todayPrices as any[], yesterdayPrices as any[])
    const topRisers = priceChanges.sort((a, b) => b.change - a.change).slice(0, 3)
    const topFallers = priceChanges.sort((a, b) => a.change - b.change).slice(0, 3)

    // 6. Shape the final dashboard object
    const dashboardData = {
      user: {
        email: user.email,
        full_name: profile.full_name,
      },
      dashboard: {
        regionName: userRegionName,
        weather: weatherData,
        topRisers,
        topFallers,
        recentPosts: recentPostsData?.map(post => ({
          title: (post as any).title,
          author: (post as any).profiles?.full_name || 'Anonymous',
        })),
      },
    }

    // 7. Send the response
    res.status(200).json(dashboardData)
  } catch (error: any) {
    res.status(500).json({ error: `Server error: ${error.message}` })
  }
}

// Helper function
function calculatePriceChanges(
  today: PriceEntry[],
  yesterday: { price: number; products: { id: number } }[]
) {
  const yesterdayPriceMap = new Map<number, number>()
  yesterday.forEach(item => {
    yesterdayPriceMap.set(item.products.id, item.price)
  })
  const changes: { name: string; change: number }[] = []
  today.forEach(item => {
    const yestPrice = yesterdayPriceMap.get(item.products.id)
    if (yestPrice) {
      const percentChange = ((item.price - yestPrice) / yestPrice) * 100
      changes.push({
        name: item.products.name,
        change: parseFloat(percentChange.toFixed(1)),
      })
    }
  })
  return changes
}
