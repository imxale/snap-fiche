import { getAuth } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

// Composants (assure-toi que les chemins sont bons)
import ChapterHeader from './ChapterHeader'
import UploadForm from './UploadForm'
import FlashcardItem from './FlashcardItem'
import QuizGenerator from './QuizGenerator'
import UploadCaseForm from '@/components/UploadCaseForm'
// Tu devras créer ce composant (sur le même modèle que FlashcardItem)
import PracticalCaseItem from '@/components/PracticalCaseItem' 
import GenerateCaseButton from '@/components/GenerateCaseButton'
import GeneratedCaseView from '@/components/GeneratedCaseView'

export default async function ChapterPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params
  const { supabase, user } = await getAuth()

  // 1. Récupération du chapitre
  const { data: chapter } = await supabase
    .from('chapters')
    .select('*, subjects(id, name)')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!chapter) redirect('/')

  // 2. Récupération des Fiches (Théorie)
  const { data: flashcards } = await supabase
    .from('flashcards')
    .select('*')
    .eq('chapter_id', id)
    .order('created_at', { ascending: false })

  // 3. Récupération des Exemples de Cas Pratiques (Méthodologie)
  const { data: practicalCases } = await supabase
    .from('practical_cases')
    .select('*')
    .eq('chapter_id', id)
    .order('created_at', { ascending: false })

  // 4. Récupération du dernier Quiz
  const { data: latestQuiz } = await supabase
    .from('quizzes')
    .select('id')
    .eq('chapter_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  // 5. Récupération du dernier Cas Généré
  const { data: generatedCases } = await supabase
    .from('generated_cases')
    .select('case_data')
    .eq('chapter_id', chapter.id)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)

  const latestCase = generatedCases?.[0]?.case_data
  const hasExtractedFlashcards = flashcards?.some(f => f.status === 'extracted') || false

  return (
    <div className="mx-auto w-full max-w-4xl p-8 flex flex-col gap-12">
      <ChapterHeader chapter={chapter} />

      {/* =========================================
          PILIER 1 : LA THÉORIE (FICHES & QUIZ) 
      ========================================= */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 border-b border-zinc-200 pb-2">
          <span className="text-2xl">📚</span>
          <h2 className="text-2xl font-bold text-zinc-900">Théorie (Cours)</h2>
        </div>

        <UploadForm chapterId={id} userId={user.id} />
        
        <div className="grid grid-cols-1 gap-6">
          {flashcards?.map((fiche) => (
            <FlashcardItem key={fiche.id} fiche={fiche} />
          ))}

          {(!flashcards || flashcards.length === 0) && (
            <div className="rounded-lg border-2 border-dashed border-zinc-200 p-8 text-center text-zinc-500">
              Aucune fiche de cours. Prends tes notes en photo !
            </div>
          )}
        </div>

        <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-6">
          <h3 className="mb-4 text-lg font-bold text-zinc-900">Validation des connaissances</h3>
          <QuizGenerator chapterId={id} hasExtractedFlashcards={hasExtractedFlashcards} />
          {latestQuiz && (
            <Link 
              href={`/chapitres/${id}/quiz/${latestQuiz.id}`}
              className="mt-4 block w-full text-center bg-green-600 text-white py-3 rounded-md font-bold hover:bg-green-700 transition-colors"
            >
              ✍️ Lancer le Quiz de révision
            </Link>
          )}
        </div>
      </section>

      {/* =========================================
          PILIER 2 : LA MÉTHODOLOGIE (EXEMPLES PROF) 
      ========================================= */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 border-b border-zinc-200 pb-2">
          <span className="text-2xl">📝</span>
          <h2 className="text-2xl font-bold text-zinc-900">Exemples de Cas Pratiques</h2>
        </div>
        <p className="text-sm text-zinc-500 mb-4">Ajoute ici les exercices corrigés par ton professeur pour que l'IA comprenne le format attendu à l'examen.</p>

        <UploadCaseForm chapterId={id} />

        <div className="grid grid-cols-1 gap-6">
          {practicalCases?.map((pCase) => (
            <PracticalCaseItem key={pCase.id} practicalCase={pCase} />
          ))}

          {(!practicalCases || practicalCases.length === 0) && (
            <div className="rounded-lg border-2 border-dashed border-zinc-200 p-8 text-center text-zinc-500">
              Aucun exemple ajouté.
            </div>
          )}
        </div>
      </section>

      {/* =========================================
          PILIER 3 : L'ENTRAÎNEMENT (GÉNÉRATION IA) 
      ========================================= */}
      <section className="space-y-6 rounded-2xl border-2 border-indigo-100 bg-indigo-50/50 p-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-2xl">🚀</span>
          <h2 className="text-2xl font-bold text-indigo-900">Entraînement sur mesure</h2>
        </div>
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <p className="text-sm text-indigo-700/80 max-w-lg">
            Génère un problème inédit basé sur ta théorie et calqué sur le style de tes exemples de cas pratiques.
          </p>
          <GenerateCaseButton chapterId={chapter.id} />
        </div>

        {latestCase ? (
          <GeneratedCaseView caseData={latestCase} />
        ) : (
          <div className="text-center p-6 bg-white/60 rounded-xl border border-indigo-100 border-dashed">
            <p className="text-indigo-400 italic">Aucun entraînement généré pour le moment.</p>
          </div>
        )}
      </section>
    </div>
  )
}