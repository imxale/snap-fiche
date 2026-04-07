import { getAuth } from '@/utils/supabase/server'

export async function getProfile(userId: string) {
  const { supabase } = await getAuth()

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  return profile
}