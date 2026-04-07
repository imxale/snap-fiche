import { getAuth } from '@/utils/supabase/server'

export async function getFlashcardsCountByUserId(userId: string) {
  const { supabase } = await getAuth()
  const { count } = await supabase
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)

  return count || 0
}