import { createPagesBrowserClient } from '@supabase/auth-helpers-nextjs'

// We are replacing 'createClient' with 'createPagesBrowserClient'
// This is the fix.
export const supabase = createPagesBrowserClient()
