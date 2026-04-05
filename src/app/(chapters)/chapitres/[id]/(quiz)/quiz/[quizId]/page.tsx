import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import QuizPlayer from './QuizPlayer'

export default async function QuizPage({ 
  params 
}: { 
  params: Promise<{ id: string, quizId: string }> 
}) {
  const { id, quizId } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  // Récupération du quiz spécifique
  const { data: quiz } = await supabase
    .from('quizzes')
    .select('*, chapters(title)')
    .eq('id', quizId)
    .eq('user_id', user.id)
    .single()

  if (!quiz) redirect(`/chapitres/${id}`)

  return (
    <div className="mx-auto max-w-2xl p-8">
      <QuizPlayer 
        quizData={quiz.quiz_data} 
        chapterTitle={quiz.chapters?.title} 
        chapterId={id} 
      />
    </div>
  )
}