'use server'

import { getAuth } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { aiService } from '@/services/ai.services'

export async function extractFlashcardText(flashcardId: string) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  // 1. Récupération
  const { data: flashcard, error: fetchError } = await supabase
    .from('flashcards')
    .select(`image_path, chapters (subjects (context)), chapter_id`)
    .eq('id', flashcardId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !flashcard) throw new Error("Fiche introuvable")

  const chapterData = flashcard.chapters as any
  const subjectContext = chapterData?.subjects?.context || "domaine académique général"

  // 2. Téléchargement de l'image
  const { data: fileData, error: downloadError } = await supabase.storage
    .from('fiche_images')
    .download(flashcard.image_path)

  if (downloadError) throw new Error("Impossible de récupérer l'image")

  // 3. Appel au service IA isolé
  const extractedText = await aiService.extractTextFromImage(fileData, fileData.type, subjectContext)

  // 4. Mise à jour de la BDD
  const { error: updateError } = await supabase.from('flashcards')
    .update({ extracted_text: extractedText, status: 'extracted' })
    .eq('id', flashcardId)

  if (updateError) throw new Error("Erreur lors de la sauvegarde du texte")

  // Rafraîchissement des données côté client
  revalidatePath(`/chapitres/${flashcard.chapter_id}`) // Adapte le chemin selon ton routage
  
  return { success: true }
}