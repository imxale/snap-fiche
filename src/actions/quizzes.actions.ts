'use server'

import { getAuth } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { aiService } from '@/services/ai.services'

export async function generateQuiz(chapterId: string, questionCount: number = 10, includeTrueFalse: boolean = false) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  // 1. Contexte du chapitre
  const { data: chapterInfo, error: chapterError } = await supabase
    .from('chapters')
    .select('subjects(name, context)')
    .eq('id', chapterId)
    .single()

  if (chapterError) throw new Error("Impossible de trouver le chapitre.")
  
  const subjectData = chapterInfo.subjects as any
  const subjectName = subjectData?.name || "cette matière"
  const subjectContext = subjectData?.context || "domaine académique universitaire"

  // 2. Récupération des textes
  const { data: flashcards, error: fetchError } = await supabase
    .from('flashcards')
    .select('extracted_text')
    .eq('chapter_id', chapterId)
    .eq('user_id', user.id)
    .eq('status', 'extracted')

  if (fetchError || !flashcards || flashcards.length === 0) {
    throw new Error("Aucun texte à analyser. Lance d'abord la lecture OCR sur tes fiches.")
  }

  const combinedText = flashcards.map(f => f.extracted_text).join('\n\n---\n\n')

  // 3. Appel au service IA
  const quizData = await aiService.generateQuizJson(combinedText, subjectName, subjectContext, questionCount, includeTrueFalse)

  // 4. Nettoyage et Sauvegarde
  await supabase.from('quizzes').delete().eq('chapter_id', chapterId).eq('user_id', user.id)

  const { error: dbError } = await supabase.from('quizzes').insert({
    chapter_id: chapterId,
    user_id: user.id,
    quiz_data: quizData
  })

  if (dbError) throw new Error("Erreur lors de la sauvegarde du quiz dans la base de données")

  // Rafraîchissement de la page UI
  revalidatePath(`/chapitres/${chapterId}`)

  return { success: true }
}