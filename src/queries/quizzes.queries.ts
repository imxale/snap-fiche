import { getAuth } from '@/utils/supabase/server'

export async function getQuiz(id: string) {
  const { supabase } = await getAuth()
  const { data: quiz } = await supabase
    .from('quizzes')
    .select('*')
    .eq('id', id)
    .single()

  return quiz || null
}