import { getAuth } from '@/utils/supabase/server'

export async function getChaptersBySubjectId(id: string) {
  const { supabase } = await getAuth()
  const { data: chapters } = await supabase
    .from('chapters')
    .select('*')
    .eq('subject_id', id)
    .order('created_at', { ascending: false })

  return chapters || []
}