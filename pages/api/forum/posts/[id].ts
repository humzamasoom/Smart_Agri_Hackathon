import { NextApiRequest, NextApiResponse } from 'next'
import { createPagesServerClient } from '@supabase/auth-helpers-nextjs'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const supabase = createPagesServerClient({ req, res })
  const { data: { user } } = await supabase.auth.getUser()
  const postId = req.query.id as string

  if (!user) return res.status(401).json({ error: 'Unauthorized' })

  try {
    switch (req.method) {
      case 'GET':
        // Fetch single post and all its comments
        const { data: post, error } = await supabase
          .from('forum_posts')
          .select(`
            id,
            title,
            content,
            created_at,
            author_id,
            profiles ( full_name ),
            forum_comments (
              id,
              content,
              created_at,
              author_id,
              profiles ( full_name )
            )
          `)
          .eq('id', postId)
          .single()

        if (error) throw error
        return res.status(200).json(post)

      case 'POST':
        // Add a new comment to this post
        const { commentContent } = req.body
        
        const { data: newComment, error: commentError } = await supabase
          .from('forum_comments')
          .insert({
            post_id: postId,
            content: commentContent,
            author_id: user.id
          })
          .select('id, content')
          .single()
        
        if (commentError) throw commentError
        return res.status(201).json(newComment)

      case 'PUT':
        // Update post (only if user is the author)
        const { title: newTitle, content: newContent } = req.body
        
        const { data: updatedPost, error: updateError } = await supabase
          .from('forum_posts')
          .update({ title: newTitle, content: newContent })
          .eq('id', postId)
          .eq('author_id', user.id) // RLS check for author
          .select('id, title')
          .single()

        if (updateError) throw updateError
        if (!updatedPost) return res.status(403).json({ error: 'Forbidden: You do not own this post.' })
        return res.status(200).json(updatedPost)

      case 'DELETE':
        // Delete post (only if user is the author)
        const { error: deleteError } = await supabase
          .from('forum_posts')
          .delete()
          .eq('id', postId)
          .eq('author_id', user.id) // RLS check for author
          
        if (deleteError) throw deleteError
        return res.status(204).end()

      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE'])
        return res.status(405).json({ error: `Method ${req.method} Not Allowed` })
    }
  } catch (error: any) {
    console.error(`Forum Post [${postId}] API Error:`, error.message)
    return res.status(500).json({ error: error.message })
  }
}

