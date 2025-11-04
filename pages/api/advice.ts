import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'
import OpenAI from 'openai'

// 1. 🚀 SERVER-SIDE CACHE FOR AI
const adviceCache = new Map<
  number, // Key will be the region_id
  { data: any; timestamp: number }
>()
const CACHE_DURATION_MS = 1000 * 60 * 30 // 30 minutes

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

// Helper to get the minimal data for the AI
async function getContextForAI(supabase: any, regionId: number) {
  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

  // 1. Get region name for weather
  const { data: region } = await supabase
    .from('regions')
    .select('name')
    .eq('id', regionId)
    .single()

  // 2. Get Weather
  let weatherInfo = "Weather data unavailable."
  const apiKey = process.env.OPENWEATHER_API_KEY
  if (apiKey && region?.name) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${region.name},PK&appid=${apiKey}&units=metric`
    try {
      const weatherRes = await fetch(url)
      const data = await weatherRes.json()
      weatherInfo = `Condition: ${data.weather[0]?.description}, Temp: ${Math.round(data.main.temp)}C, Humidity: ${data.main.humidity}%`
    } catch (e) {
      /* Fails silently */
    }
  }

  // 3. Get Top Riser
  const { data: prices } = await supabase.rpc('get_price_changes_for_region', {
    region_id_param: regionId,
    today_param: today,
    yesterday_param: yesterday
  })

  let topRiserInfo = "No significant price changes."
  if (prices && prices.length > 0) {
    const topRiser = (prices as any[]).sort((a,b) => b.change - a.change)[0]
    if (topRiser.change > 0) {
      topRiserInfo = `Top Riser: ${topRiser.name} is up ${topRiser.change}%`
    }
  }

  return { weatherInfo, topRiserInfo }
}

// --- Main API Handler (UPDATED) ---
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

    // 2. 🚀 CHECK CACHE FIRST
    const cacheKey = profile.region_id
    const cached = adviceCache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MS) {
      return res.status(200).json(cached.data) // Return from cache
    }

    // 3. If cache is stale, get new advice
    const { weatherInfo, topRiserInfo } = await getContextForAI(supabase, profile.region_id)

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a helpful farming assistant for a farmer in Pakistan. Your goal is to provide 3 short, actionable tips based on the provided data. You MUST respond in a valid JSON object with a single key "advice" which contains an array of 3 objects. Each object must have an "icon" (string) and "text" (string). Use icons from the Material Symbols library (e.g., 'water_drop', 'trending_up', 'bug_report', 'thermostat', 'wind_power').`,
        },
        {
          role: 'user',
          content: `Here is my data:
      - Weather: ${weatherInfo}
      - Market: ${topRiserInfo}`
        },
      ],
    })

    const adviceJson = JSON.parse(completion.choices[0].message.content || '{}')

    // 4. 🚀 SAVE NEW ADVICE TO CACHE
    adviceCache.set(cacheKey, { data: adviceJson, timestamp: Date.now() })

    res.status(200).json(adviceJson)
  } catch (error: any) {
    console.error("OpenAI Error:", error.message)
    res.status(500).json({ error: 'Failed to generate AI advice.' })
  }
}
