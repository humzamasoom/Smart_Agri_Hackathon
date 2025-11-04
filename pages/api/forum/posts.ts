import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const supabase = createPagesServerClient({ req, res })

  // Authenticate user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return res.status(401).json({ error: 'Unauthorized' })

  try {
    switch (req.method) {
      case 'GET':
        // Fetch all forum posts with author info and comment counts
        const { data: posts, error: postsError } = await supabase
          .from('forum_posts')
          .select(`
            id,
            title,
            content,
            created_at,
            author_id,
            profiles ( full_name ),
            forum_comments ( count )
          `)
          .order('created_at', { ascending: false })

        if (postsError) throw postsError
        return res.status(200).json(posts)

      case 'POST':
        // Create a new forum post
        const { title, content } = req.body

        if (!title || !content) {
          return res.status(400).json({ error: 'Title and content are required.' })
        }

        const { data: newPost, error: createError } = await supabase
          .from('forum_posts')
          .insert({
            title,
            content,
            author_id: user.id,
          })
          .select('id, title, content, created_at')
          .single()

        if (createError) throw createError
        return res.status(201).json(newPost)

      default:
        res.setHeader('Allow', ['GET', 'POST'])
        return res.status(405).json({ error: `Method ${req.method} Not Allowed` })
    }
  } catch (error: any) {
    console.error('Forum Posts API Error:', error.message)
    return res.status(500).json({ error: error.message })
  }
}

