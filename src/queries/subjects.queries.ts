import { getAuth } from '@/utils/supabase/server'

export async function getSubjectsCountByUserId(userId: string) {
  const { supabase } = await getAuth()
  const { count } = await supabase
    .from('subjects')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)

  return count || 0
}

export async function getSubject(id: string) {
  const { supabase } = await getAuth()
  const { data: subject } = await supabase
    .from('subjects')
    .select('*')
    .eq('id', id)
    .single()

  return subject || null
}