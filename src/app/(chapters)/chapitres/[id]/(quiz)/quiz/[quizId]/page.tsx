import { redirect } from 'next/navigation'
import QuizPlayer from './QuizPlayer'
import { getQuiz } from '@/queries/quizzes.queries'

export default async function QuizPage({ 
  params 
}: { 
  params: Promise<{ chapterId: string, quizId: string }> 
}) {
  const { chapterId, quizId } = await params
  const quiz = await getQuiz(quizId)

  if (!quiz) redirect(`/chapitres/${chapterId}`)

  return (
    <div className="mx-auto max-w-2xl p-8">
      <QuizPlayer 
        quizData={quiz.quiz_data} 
        chapterTitle={quiz.chapters?.title} 
        chapterId={chapterId} 
      />
    </div>
  )
}