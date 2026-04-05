import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import UploadForm from './UploadForm'
import FlashcardItem from './FlashcardItem'
import QuizGenerator from './QuizGenerator'
import ChapterHeader from './ChapterHeader'

export default async function ChapterPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  // Récupération du chapitre
  const { data: chapter } = await supabase
    .from('chapters')
    .select('*, subjects(id, name)')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!chapter) redirect('/')

  // Récupération des fiches (photos) liées à ce chapitre
  const { data: flashcards } = await supabase
    .from('flashcards')
    .select('*')
    .eq('chapter_id', id)
    .order('created_at', { ascending: false })

    // Récupérer le dernier quiz généré pour ce chapitre
    const { data: latestQuiz } = await supabase
    .from('quizzes')
    .select('id')
    .eq('chapter_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      <ChapterHeader chapter={chapter} />

      {/* Zone d'upload client-side */}
      <section className="mb-12 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900">Ajouter une fiche (Photo)</h2>
        <UploadForm chapterId={id} userId={user.id} />
      </section>

      {/* Liste des fiches */}
      <section>
        <h2 className="mb-6 text-xl font-semibold text-zinc-900">
          Fiche{flashcards?.length === 1 ? '' : 's'} ({flashcards?.length || 0})
        </h2>
        
        <div className="flex flex-col gap-6">
          {flashcards?.map((fiche) => (
            <FlashcardItem key={fiche.id} fiche={fiche} />
          ))}

          {(!flashcards || flashcards.length === 0) && (
            <div className="col-span-full rounded-lg border-2 border-dashed border-zinc-200 p-8 text-center text-zinc-500">
              Aucune fiche pour le moment. Prends ton cours en photo !
            </div>
          )}
        </div>

        <QuizGenerator chapterId={id} hasExtractedFlashcards={flashcards?.some(f => f.status === 'extracted') || false} />

        {latestQuiz && (
            <div className="mt-4">
                <Link 
                href={`/chapitres/${id}/quiz/${latestQuiz.id}`}
                className="block w-full text-center bg-green-600 py-4 rounded-xl font-bold hover:bg-green-700 transition-transform hover:scale-[1.02]"
                >
                ✍️ Lancer le Quiz de révision
                </Link>
            </div>
            )}
      </section>
    </div>
  )
}